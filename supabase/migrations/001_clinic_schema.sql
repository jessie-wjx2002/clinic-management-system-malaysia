create extension if not exists "pgcrypto";

create type public.user_role as enum ('doctor', 'staff');
create type public.patient_type as enum ('CASH', 'PANEL');
create type public.relationship_type as enum ('SELF', 'WIFE', 'CHILD');
create type public.consultation_status as enum ('DRAFT', 'COMPLETED', 'DISPENSED');
create type public.inventory_transaction_type as enum ('STOCK_IN', 'DISPENSED');
create type public.invoice_type as enum ('CASH', 'CORPORATE');
create type public.payment_status as enum ('PAID', 'PENDING');

create table public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null,
  username text not null unique,
  role public.user_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  ic_number text not null unique,
  full_name text not null,
  phone text,
  address text,
  date_of_birth date,
  gender text,
  patient_type public.patient_type not null default 'CASH',
  company_name text,
  employee_ic text,
  relationship public.relationship_type,
  created_by_user_id uuid references public.user_profiles(id),
  updated_by_user_id uuid references public.user_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint panel_fields_required check (
    patient_type = 'CASH'
    or (company_name is not null and relationship is not null)
  )
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  doctor_id uuid not null references public.user_profiles(id),
  consultation_date timestamptz not null default now(),
  diagnosis text,
  notes text,
  status public.consultation_status not null default 'DRAFT',
  created_by_user_id uuid references public.user_profiles(id),
  updated_by_user_id uuid references public.user_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  medicine_name text not null unique,
  unit_name text not null,
  minimum_stock_level integer not null default 0 check (minimum_stock_level >= 0),
  active boolean not null default true,
  created_by_user_id uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.medicine_batches (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id),
  batch_number text not null,
  expiry_date date not null,
  quantity_received integer not null check (quantity_received > 0),
  quantity_remaining integer not null check (quantity_remaining >= 0),
  date_received date not null default current_date,
  received_by_user_id uuid not null references public.user_profiles(id),
  created_at timestamptz not null default now(),
  unique (medicine_id, batch_number)
);

create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id),
  quantity_prescribed integer not null check (quantity_prescribed > 0),
  created_by_user_id uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  consultation_id uuid not null unique references public.consultations(id),
  invoice_number text not null unique,
  consultation_fee numeric(12,2) not null default 0 check (consultation_fee >= 0),
  medicine_total numeric(12,2) not null default 0 check (medicine_total >= 0),
  other_charges numeric(12,2) not null default 0 check (other_charges >= 0),
  grand_total numeric(12,2) not null default 0 check (grand_total >= 0),
  invoice_type public.invoice_type not null,
  payment_status public.payment_status not null,
  created_by_user_id uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(12,2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now()
);

create table public.prescription_dispensing (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id),
  prescription_id uuid not null references public.prescriptions(id),
  batch_id uuid not null references public.medicine_batches(id),
  quantity_dispensed integer not null check (quantity_dispensed > 0),
  dispensed_by_user_id uuid not null references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id),
  transaction_type public.inventory_transaction_type not null,
  quantity integer not null check (quantity > 0),
  batch_id uuid not null references public.medicine_batches(id),
  consultation_id uuid references public.consultations(id),
  invoice_id uuid references public.invoices(id),
  performed_by_user_id uuid not null references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create index patients_search_idx on public.patients using gin (
  to_tsvector('simple', coalesce(ic_number, '') || ' ' || coalesce(full_name, '') || ' ' || coalesce(phone, ''))
);
create index medicine_batches_fifo_idx on public.medicine_batches (medicine_id, expiry_date, created_at) where quantity_remaining > 0;
create index consultations_patient_idx on public.consultations (patient_id, consultation_date desc);
create index invoices_status_idx on public.invoices (payment_status, created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger user_profiles_touch before update on public.user_profiles for each row execute function public.touch_updated_at();
create trigger patients_touch before update on public.patients for each row execute function public.touch_updated_at();
create trigger consultations_touch before update on public.consultations for each row execute function public.touch_updated_at();

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.user_profiles where auth_user_id = auth.uid() and active = true
$$;

create or replace function public.current_profile_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profiles where auth_user_id = auth.uid() and active = true
$$;

create or replace function public.assert_staff()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.current_profile_role() <> 'staff' then
    raise exception 'Only staff can perform this action';
  end if;
end;
$$;

create or replace function public.receive_stock(
  p_medicine_id uuid,
  p_batch_number text,
  p_expiry_date date,
  p_quantity integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_batch_id uuid;
begin
  perform public.assert_staff();
  if p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  insert into public.medicine_batches (
    medicine_id, batch_number, expiry_date, quantity_received, quantity_remaining, received_by_user_id
  )
  values (p_medicine_id, p_batch_number, p_expiry_date, p_quantity, p_quantity, v_profile_id)
  returning id into v_batch_id;

  insert into public.inventory_transactions (
    medicine_id, transaction_type, quantity, batch_id, performed_by_user_id
  )
  values (p_medicine_id, 'STOCK_IN', p_quantity, v_batch_id, v_profile_id);

  return v_batch_id;
end;
$$;

create or replace function public.dispense_consultation(
  p_consultation_id uuid,
  p_consultation_fee numeric default 30,
  p_other_charges numeric default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_patient_id uuid;
  v_patient_type public.patient_type;
  v_invoice_id uuid;
  v_invoice_number text;
  v_invoice_type public.invoice_type;
  v_payment_status public.payment_status;
  v_prescription record;
  v_batch record;
  v_needed integer;
  v_take integer;
  v_medicine_total numeric(12,2) := 0;
begin
  perform public.assert_staff();

  select c.patient_id, p.patient_type
    into v_patient_id, v_patient_type
  from public.consultations c
  join public.patients p on p.id = c.patient_id
  where c.id = p_consultation_id
    and c.status = 'COMPLETED'
  for update;

  if v_patient_id is null then
    raise exception 'Completed consultation not found';
  end if;

  if exists (select 1 from public.invoices where consultation_id = p_consultation_id) then
    raise exception 'Consultation already invoiced';
  end if;

  v_invoice_type := case when v_patient_type = 'PANEL' then 'CORPORATE'::public.invoice_type else 'CASH'::public.invoice_type end;
  v_payment_status := case when v_patient_type = 'PANEL' then 'PENDING'::public.payment_status else 'PAID'::public.payment_status end;
  v_invoice_number := 'INV-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.invoices (
    patient_id, consultation_id, invoice_number, consultation_fee, medicine_total,
    other_charges, grand_total, invoice_type, payment_status, created_by_user_id
  )
  values (
    v_patient_id, p_consultation_id, v_invoice_number, p_consultation_fee, 0,
    p_other_charges, p_consultation_fee + p_other_charges, v_invoice_type, v_payment_status, v_profile_id
  )
  returning id into v_invoice_id;

  insert into public.invoice_items (invoice_id, item_name, quantity, unit_price)
  values (v_invoice_id, 'Consultation Fee', 1, p_consultation_fee);

  if p_other_charges > 0 then
    insert into public.invoice_items (invoice_id, item_name, quantity, unit_price)
    values (v_invoice_id, 'Other Charges', 1, p_other_charges);
  end if;

  for v_prescription in
    select pr.id as prescription_id, pr.medicine_id, pr.quantity_prescribed, m.medicine_name
    from public.prescriptions pr
    join public.medicines m on m.id = pr.medicine_id
    where pr.consultation_id = p_consultation_id
    order by pr.created_at
  loop
    v_needed := v_prescription.quantity_prescribed;

    for v_batch in
      select id, quantity_remaining
      from public.medicine_batches
      where medicine_id = v_prescription.medicine_id
        and quantity_remaining > 0
        and expiry_date >= current_date
      order by expiry_date asc, created_at asc
      for update
    loop
      exit when v_needed <= 0;
      v_take := least(v_needed, v_batch.quantity_remaining);

      update public.medicine_batches
      set quantity_remaining = quantity_remaining - v_take
      where id = v_batch.id and quantity_remaining >= v_take;

      insert into public.prescription_dispensing (
        consultation_id, prescription_id, batch_id, quantity_dispensed, dispensed_by_user_id
      )
      values (p_consultation_id, v_prescription.prescription_id, v_batch.id, v_take, v_profile_id);

      insert into public.inventory_transactions (
        medicine_id, transaction_type, quantity, batch_id, consultation_id, invoice_id, performed_by_user_id
      )
      values (v_prescription.medicine_id, 'DISPENSED', v_take, v_batch.id, p_consultation_id, v_invoice_id, v_profile_id);

      v_needed := v_needed - v_take;
    end loop;

    if v_needed > 0 then
      raise exception 'Insufficient non-expired stock for %', v_prescription.medicine_name;
    end if;

    insert into public.invoice_items (invoice_id, item_name, quantity, unit_price)
    values (v_invoice_id, v_prescription.medicine_name, v_prescription.quantity_prescribed, 0);
  end loop;

  select coalesce(sum(line_total), 0)
    into v_medicine_total
  from public.invoice_items
  where invoice_id = v_invoice_id and item_name not in ('Consultation Fee', 'Other Charges');

  update public.invoices
  set medicine_total = v_medicine_total,
      grand_total = p_consultation_fee + p_other_charges + v_medicine_total
  where id = v_invoice_id;

  update public.consultations
  set status = 'DISPENSED', updated_by_user_id = v_profile_id
  where id = p_consultation_id;

  return v_invoice_id;
end;
$$;

create or replace view public.medicine_stock_summary as
select
  m.id,
  m.medicine_name,
  m.unit_name,
  m.minimum_stock_level,
  m.active,
  coalesce(sum(b.quantity_remaining), 0)::integer as total_stock,
  coalesce(sum(b.quantity_remaining) filter (where b.expiry_date < current_date), 0)::integer as expired_stock,
  min(b.expiry_date) filter (where b.quantity_remaining > 0 and b.expiry_date >= current_date) as nearest_expiry,
  coalesce(sum(b.quantity_remaining) filter (where b.expiry_date between current_date and current_date + interval '90 days'), 0)::integer as expiring_soon_stock
from public.medicines m
left join public.medicine_batches b on b.medicine_id = m.id
group by m.id;

alter table public.user_profiles enable row level security;
alter table public.patients enable row level security;
alter table public.consultations enable row level security;
alter table public.medicines enable row level security;
alter table public.medicine_batches enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_dispensing enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

create policy "active users read profiles" on public.user_profiles for select using (public.current_profile_id() is not null);
create policy "staff manage profiles" on public.user_profiles for all using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');

create policy "active users read patients" on public.patients for select using (public.current_profile_id() is not null);
create policy "staff insert patients" on public.patients for insert with check (public.current_profile_role() = 'staff');
create policy "staff update patients" on public.patients for update using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');

create policy "active users read consultations" on public.consultations for select using (public.current_profile_id() is not null);
create policy "doctor creates consultations" on public.consultations for insert with check (public.current_profile_role() = 'doctor' and doctor_id = public.current_profile_id());
create policy "doctor edits own draft completed consultations" on public.consultations for update using (
  public.current_profile_role() = 'doctor' and doctor_id = public.current_profile_id() and status in ('DRAFT', 'COMPLETED')
) with check (
  public.current_profile_role() = 'doctor' and doctor_id = public.current_profile_id()
);
create policy "staff updates dispensing status" on public.consultations for update using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');

create policy "active users read medicines" on public.medicines for select using (public.current_profile_id() is not null);
create policy "staff manage medicines" on public.medicines for all using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');

create policy "active users read batches" on public.medicine_batches for select using (public.current_profile_id() is not null);
create policy "staff manage batches" on public.medicine_batches for all using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');

create policy "active users read prescriptions" on public.prescriptions for select using (public.current_profile_id() is not null);
create policy "doctor manages prescriptions" on public.prescriptions for all using (
  exists (
    select 1 from public.consultations c
    where c.id = consultation_id and c.doctor_id = public.current_profile_id() and c.status in ('DRAFT', 'COMPLETED')
  )
) with check (
  exists (
    select 1 from public.consultations c
    where c.id = consultation_id and c.doctor_id = public.current_profile_id() and c.status in ('DRAFT', 'COMPLETED')
  )
);

create policy "staff read transactions" on public.inventory_transactions for select using (public.current_profile_role() = 'staff');
create policy "staff insert transactions" on public.inventory_transactions for insert with check (public.current_profile_role() = 'staff');

create policy "staff read dispensing" on public.prescription_dispensing for select using (public.current_profile_role() = 'staff');
create policy "staff insert dispensing" on public.prescription_dispensing for insert with check (public.current_profile_role() = 'staff');

create policy "active users read invoices" on public.invoices for select using (public.current_profile_id() is not null);
create policy "staff manage invoices" on public.invoices for all using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');

create policy "active users read invoice items" on public.invoice_items for select using (public.current_profile_id() is not null);
create policy "staff manage invoice items" on public.invoice_items for all using (public.current_profile_role() = 'staff') with check (public.current_profile_role() = 'staff');
