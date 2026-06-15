import { supabase } from '../lib/supabase';
import type { Consultation, Invoice, InvoiceItem, Medicine, Patient, StockSummary } from '../types/database';

export async function searchPatients(query = '') {
  let request = supabase.from('patients').select('*').order('updated_at', { ascending: false }).limit(50);
  if (query.trim()) {
    const q = `%${query.trim()}%`;
    request = request.or(`ic_number.ilike.${q},full_name.ilike.${q},phone.ilike.${q}`);
  }
  const { data, error } = await request;
  if (error) throw error;
  return (data ?? []) as Patient[];
}

export async function savePatient(patient: Partial<Patient>) {
  const { data, error } = await supabase.from('patients').upsert(patient).select('*').single();
  if (error) throw error;
  return data as Patient;
}

export async function listMedicines() {
  const { data, error } = await supabase.from('medicines').select('*').order('medicine_name');
  if (error) throw error;
  return (data ?? []) as Medicine[];
}

export async function saveMedicine(medicine: Partial<Medicine>) {
  const { data, error } = await supabase.from('medicines').upsert(medicine).select('*').single();
  if (error) throw error;
  return data as Medicine;
}

export async function receiveStock(input: {
  medicineId: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
}) {
  const { data, error } = await supabase.rpc('receive_stock', {
    p_medicine_id: input.medicineId,
    p_batch_number: input.batchNumber,
    p_expiry_date: input.expiryDate,
    p_quantity: input.quantity,
  });
  if (error) throw error;
  return data;
}

export async function stockSummary() {
  const { data, error } = await supabase.from('medicine_stock_summary').select('*').order('medicine_name');
  if (error) throw error;
  return (data ?? []) as StockSummary[];
}

export async function listConsultations(status?: Consultation['status']) {
  let request = supabase
    .from('consultations')
    .select('*, patients(full_name, ic_number), user_profiles(full_name)')
    .order('consultation_date', { ascending: false })
    .limit(100);
  if (status) request = request.eq('status', status);
  const { data, error } = await request;
  if (error) throw error;
  return (data ?? []) as Array<Consultation & { patients?: { full_name: string; ic_number: string }; user_profiles?: { full_name: string } }>;
}

export async function createConsultation(input: {
  patientId: string;
  doctorId: string;
  diagnosis: string;
  notes: string;
  prescriptions: Array<{ medicine_id: string; quantity_prescribed: number }>;
}) {
  const { data: consultation, error } = await supabase
    .from('consultations')
    .insert({
      patient_id: input.patientId,
      doctor_id: input.doctorId,
      diagnosis: input.diagnosis,
      notes: input.notes,
      status: 'COMPLETED',
      created_by_user_id: input.doctorId,
      updated_by_user_id: input.doctorId,
    })
    .select('*')
    .single();
  if (error) throw error;

  if (input.prescriptions.length) {
    const { error: prescriptionError } = await supabase.from('prescriptions').insert(
      input.prescriptions.map((item) => ({
        consultation_id: consultation.id,
        medicine_id: item.medicine_id,
        quantity_prescribed: item.quantity_prescribed,
        created_by_user_id: input.doctorId,
      })),
    );
    if (prescriptionError) throw prescriptionError;
  }
  return consultation as Consultation;
}

export async function dispenseConsultation(consultationId: string, consultationFee: number, otherCharges: number) {
  const { data, error } = await supabase.rpc('dispense_consultation', {
    p_consultation_id: consultationId,
    p_consultation_fee: consultationFee,
    p_other_charges: otherCharges,
  });
  if (error) throw error;
  return data;
}

export async function listInvoices() {
  const { data, error } = await supabase
    .from('invoices')
    .select('*, patients(full_name, ic_number, company_name), invoice_items(*)')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as Array<Invoice & { patients?: { full_name: string; ic_number: string; company_name: string | null }; invoice_items?: InvoiceItem[] }>;
}

export async function dashboardStats() {
  const today = new Date().toISOString().slice(0, 10);
  const [{ data: consultations }, { data: invoices }, stocks] = await Promise.all([
    supabase.from('consultations').select('id,status').gte('consultation_date', today),
    supabase.from('invoices').select('grand_total,payment_status,invoice_type,created_at').gte('created_at', today),
    stockSummary(),
  ]);

  return {
    todayConsultations: consultations?.length ?? 0,
    todayRevenue: (invoices ?? []).reduce((sum, invoice) => sum + Number(invoice.grand_total), 0),
    pendingCorporate: (invoices ?? []).filter((invoice) => invoice.invoice_type === 'CORPORATE' && invoice.payment_status === 'PENDING').length,
    lowStock: stocks.filter((stock) => stock.total_stock < stock.minimum_stock_level),
    expiringSoon: stocks.filter((stock) => stock.expiring_soon_stock > 0),
  };
}

export type InvoiceWithDetails = Invoice & {
  patients?: { full_name: string; ic_number: string; company_name: string | null };
  invoice_items?: Array<{ item_name: string; quantity: number; unit_price: number; line_total: number }>;
};
