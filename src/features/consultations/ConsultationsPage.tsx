import { FormEvent, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { createConsultation, listConsultations, listMedicines, searchPatients } from '../../services/clinic';
import type { UserProfile } from '../../types/database';

export function ConsultationsPage({ profile }: { profile: UserProfile }) {
  const { data: patients } = useAsync(() => searchPatients(), []);
  const { data: medicines } = useAsync(listMedicines, []);
  const { data: consultations, loading, error, reload } = useAsync(() => listConsultations(), []);
  const [patientId, setPatientId] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [prescriptions, setPrescriptions] = useState([{ medicine_id: '', quantity_prescribed: 1 }]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    await createConsultation({
      patientId,
      doctorId: profile.id,
      diagnosis,
      notes,
      prescriptions: prescriptions.filter((item) => item.medicine_id && item.quantity_prescribed > 0),
    });
    setPatientId('');
    setDiagnosis('');
    setNotes('');
    setPrescriptions([{ medicine_id: '', quantity_prescribed: 1 }]);
    await reload();
  }

  return (
    <>
      <PageHeader title="Consultations" description="Create completed consultation records with prescription items." />
      <div className="grid gap-5 xl:grid-cols-[460px_1fr]">
        <form className="panel p-4" onSubmit={submit}>
          <h2 className="mb-4 font-bold">New Consultation</h2>
          <div className="grid gap-3">
            <div><label className="label">Patient</label><select className="field mt-1" required value={patientId} onChange={(e) => setPatientId(e.target.value)}><option value="">Select patient</option>{patients?.map((patient) => <option key={patient.id} value={patient.id}>{patient.full_name} - {patient.ic_number}</option>)}</select></div>
            <div><label className="label">Diagnosis</label><input className="field mt-1" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} /></div>
            <div><label className="label">Notes</label><textarea className="field mt-1 min-h-24" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="label">Prescription List</label>
                <button type="button" className="btn-secondary h-8 px-2" onClick={() => setPrescriptions([...prescriptions, { medicine_id: '', quantity_prescribed: 1 }])}><Plus size={16} /> Add</button>
              </div>
              <div className="space-y-2">
                {prescriptions.map((item, index) => (
                  <div key={index} className="grid grid-cols-[1fr_90px_38px] gap-2">
                    <select className="field" value={item.medicine_id} onChange={(e) => setPrescriptions(prescriptions.map((row, rowIndex) => rowIndex === index ? { ...row, medicine_id: e.target.value } : row))}>
                      <option value="">Medicine</option>
                      {medicines?.map((medicine) => <option key={medicine.id} value={medicine.id}>{medicine.medicine_name}</option>)}
                    </select>
                    <input className="field" type="number" min={1} value={item.quantity_prescribed} onChange={(e) => setPrescriptions(prescriptions.map((row, rowIndex) => rowIndex === index ? { ...row, quantity_prescribed: Number(e.target.value) } : row))} />
                    <button type="button" className="btn-secondary h-10 px-0" onClick={() => setPrescriptions(prescriptions.filter((_, rowIndex) => rowIndex !== index))}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <button className="btn-primary mt-4 w-full" disabled={profile.role !== 'doctor'}>Save Consultation</button>
        </form>
        <section>
          {loading ? <EmptyState title="Loading consultations..." /> : error ? <EmptyState title="Unable to load consultations" detail={error} /> : (
            <div className="panel overflow-hidden">
              <table className="w-full text-sm">
                <thead className="table-head"><tr><th className="p-3">Date</th><th className="p-3">Diagnosis</th><th className="p-3">Status</th></tr></thead>
                <tbody>{(consultations ?? []).map((consultation) => <tr key={consultation.id} className="border-t border-clinic-line"><td className="p-3">{new Date(consultation.consultation_date).toLocaleString()}</td><td className="p-3 font-semibold">{consultation.diagnosis ?? '-'}</td><td className="p-3"><Badge tone={consultation.status === 'DISPENSED' ? 'green' : consultation.status === 'COMPLETED' ? 'blue' : 'amber'}>{consultation.status}</Badge></td></tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
