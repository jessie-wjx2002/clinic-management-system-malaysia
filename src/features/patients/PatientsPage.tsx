import { FormEvent, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { savePatient, searchPatients } from '../../services/clinic';
import type { Patient } from '../../types/database';

const blankPatient: Partial<Patient> = {
  ic_number: '',
  full_name: '',
  phone: '',
  address: '',
  patient_type: 'CASH',
  relationship: null,
};

export function PatientsPage() {
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<Partial<Patient>>(blankPatient);
  const { data, loading, error, reload } = useAsync(() => searchPatients(query), [query]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    await savePatient(form);
    setForm(blankPatient);
    await reload();
  }

  return (
    <>
      <PageHeader title="Patients" description="Register and search patients by IC, name, or phone." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <form className="panel p-4" onSubmit={submit}>
          <div className="mb-4 flex items-center gap-2">
            <UserPlus size={18} />
            <h2 className="font-bold">New Patient</h2>
          </div>
          <div className="grid gap-3">
            <div><label className="label">IC Number *</label><input className="field mt-1" required value={form.ic_number ?? ''} onChange={(e) => setForm({ ...form, ic_number: e.target.value })} /></div>
            <div><label className="label">Name *</label><input className="field mt-1" required value={form.full_name ?? ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div><label className="label">Phone</label><input className="field mt-1" value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="label">Address</label><textarea className="field mt-1 min-h-20" value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Patient Type</label><select className="field mt-1" value={form.patient_type} onChange={(e) => setForm({ ...form, patient_type: e.target.value as Patient['patient_type'] })}><option>CASH</option><option>PANEL</option></select></div>
              <div><label className="label">Relationship</label><select className="field mt-1" value={form.relationship ?? ''} onChange={(e) => setForm({ ...form, relationship: e.target.value ? e.target.value as Patient['relationship'] : null })}><option value="">None</option><option>SELF</option><option>WIFE</option><option>CHILD</option></select></div>
            </div>
            {form.patient_type === 'PANEL' ? (
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Company</label><input className="field mt-1" value={form.company_name ?? ''} onChange={(e) => setForm({ ...form, company_name: e.target.value })} required /></div>
                <div><label className="label">Employee IC</label><input className="field mt-1" value={form.employee_ic ?? ''} onChange={(e) => setForm({ ...form, employee_ic: e.target.value })} /></div>
              </div>
            ) : null}
          </div>
          <button className="btn-primary mt-4 w-full">Register Patient</button>
        </form>
        <section>
          <div className="panel mb-4 flex items-center gap-2 p-3">
            <Search size={18} className="text-slate-400" />
            <input className="w-full bg-transparent text-sm outline-none" placeholder="Search IC number, name, or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {loading ? <EmptyState title="Loading patients..." /> : error ? <EmptyState title="Unable to load patients" detail={error} /> : (
            <div className="panel overflow-hidden">
              <table className="w-full text-sm">
                <thead className="table-head"><tr><th className="p-3">Patient</th><th className="p-3">IC</th><th className="p-3">Phone</th><th className="p-3">Billing</th></tr></thead>
                <tbody>
                  {(data ?? []).map((patient) => (
                    <tr key={patient.id} className="border-t border-clinic-line">
                      <td className="p-3 font-semibold">{patient.full_name}</td>
                      <td className="p-3">{patient.ic_number}</td>
                      <td className="p-3">{patient.phone ?? '-'}</td>
                      <td className="p-3"><Badge tone={patient.patient_type === 'PANEL' ? 'blue' : 'green'}>{patient.patient_type}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
