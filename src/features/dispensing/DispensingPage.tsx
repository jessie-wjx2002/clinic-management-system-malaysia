import { FormEvent, useState } from 'react';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { dispenseConsultation, listConsultations } from '../../services/clinic';
import type { UserProfile } from '../../types/database';

export function DispensingPage({ profile }: { profile: UserProfile }) {
  const { data, loading, error, reload } = useAsync(() => listConsultations('COMPLETED'), []);
  const [consultationId, setConsultationId] = useState('');
  const [consultationFee, setConsultationFee] = useState(30);
  const [otherCharges, setOtherCharges] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invoiceId = await dispenseConsultation(consultationId, consultationFee, otherCharges);
    setMessage(`Dispensed successfully. Invoice ${invoiceId} created.`);
    setConsultationId('');
    await reload();
  }

  return (
    <>
      <PageHeader title="Dispensing" description="Staff dispense completed consultations; Supabase enforces FIFO, expiry checks, and stock audit rows." />
      <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
        <form className="panel p-4" onSubmit={submit}>
          <h2 className="mb-4 font-bold">Dispense Medication</h2>
          <div className="grid gap-3">
            <div><label className="label">Completed Consultation</label><select className="field mt-1" required value={consultationId} onChange={(e) => setConsultationId(e.target.value)}><option value="">Select consultation</option>{data?.map((item) => <option key={item.id} value={item.id}>{new Date(item.consultation_date).toLocaleDateString()} - {item.diagnosis ?? 'Consultation'}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Consultation Fee</label><input className="field mt-1" type="number" min={0} value={consultationFee} onChange={(e) => setConsultationFee(Number(e.target.value))} /></div>
              <div><label className="label">Other Charges</label><input className="field mt-1" type="number" min={0} value={otherCharges} onChange={(e) => setOtherCharges(Number(e.target.value))} /></div>
            </div>
          </div>
          {message ? <p className="mt-3 rounded-md bg-emerald-50 p-2 text-sm text-emerald-700">{message}</p> : null}
          <button className="btn-primary mt-4 w-full" disabled={profile.role !== 'staff'}>Dispense and Generate Invoice</button>
        </form>
        <section className="panel overflow-hidden">
          {loading ? <EmptyState title="Loading completed consultations..." /> : error ? <EmptyState title="Unable to load dispensing queue" detail={error} /> : (
            <table className="w-full text-sm">
              <thead className="table-head"><tr><th className="p-3">Date</th><th className="p-3">Diagnosis</th><th className="p-3">Status</th></tr></thead>
              <tbody>{(data ?? []).map((item) => <tr key={item.id} className="border-t border-clinic-line"><td className="p-3">{new Date(item.consultation_date).toLocaleString()}</td><td className="p-3 font-semibold">{item.diagnosis ?? '-'}</td><td className="p-3"><Badge tone="blue">{item.status}</Badge></td></tr>)}</tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
