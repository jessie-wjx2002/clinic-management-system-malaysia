import { FormEvent, useState } from 'react';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { listMedicines, receiveStock, saveMedicine, stockSummary } from '../../services/clinic';
import type { UserProfile } from '../../types/database';

export function InventoryPage({ profile }: { profile: UserProfile }) {
  const { data: medicines, reload: reloadMedicines } = useAsync(listMedicines, []);
  const { data: stocks, loading, error, reload: reloadStocks } = useAsync(stockSummary, []);
  const [medicineName, setMedicineName] = useState('');
  const [unitName, setUnitName] = useState('Tablet');
  const [minimumStockLevel, setMinimumStockLevel] = useState(20);
  const [stockForm, setStockForm] = useState({ medicineId: '', batchNumber: '', expiryDate: '', quantity: 1 });

  async function createMedicine(event: FormEvent) {
    event.preventDefault();
    await saveMedicine({ medicine_name: medicineName, unit_name: unitName, minimum_stock_level: minimumStockLevel, active: true, created_by_user_id: profile.id });
    setMedicineName('');
    await reloadMedicines();
    await reloadStocks();
  }

  async function submitStock(event: FormEvent) {
    event.preventDefault();
    await receiveStock(stockForm);
    setStockForm({ medicineId: '', batchNumber: '', expiryDate: '', quantity: 1 });
    await reloadStocks();
  }

  return (
    <>
      <PageHeader title="Inventory" description="Maintain medicine catalogue, receive stock batches, and monitor stock levels." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <div className="space-y-5">
          <form className="panel p-4" onSubmit={createMedicine}>
            <h2 className="mb-4 font-bold">Medicine Catalogue</h2>
            <div className="grid gap-3">
              <div><label className="label">Medicine Name</label><input className="field mt-1" required value={medicineName} onChange={(e) => setMedicineName(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Unit</label><select className="field mt-1" value={unitName} onChange={(e) => setUnitName(e.target.value)}><option>Tablet</option><option>Capsule</option><option>Bottle</option><option>Sachet</option><option>Tube</option></select></div>
                <div><label className="label">Min Stock</label><input className="field mt-1" type="number" min={0} value={minimumStockLevel} onChange={(e) => setMinimumStockLevel(Number(e.target.value))} /></div>
              </div>
            </div>
            <button className="btn-primary mt-4 w-full" disabled={profile.role !== 'staff'}>Save Medicine</button>
          </form>
          <form className="panel p-4" onSubmit={submitStock}>
            <h2 className="mb-4 font-bold">Receive Stock</h2>
            <div className="grid gap-3">
              <div><label className="label">Medicine</label><select className="field mt-1" required value={stockForm.medicineId} onChange={(e) => setStockForm({ ...stockForm, medicineId: e.target.value })}><option value="">Select medicine</option>{medicines?.map((medicine) => <option key={medicine.id} value={medicine.id}>{medicine.medicine_name}</option>)}</select></div>
              <div><label className="label">Batch Number</label><input className="field mt-1" required value={stockForm.batchNumber} onChange={(e) => setStockForm({ ...stockForm, batchNumber: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Expiry Date</label><input className="field mt-1" type="date" required value={stockForm.expiryDate} onChange={(e) => setStockForm({ ...stockForm, expiryDate: e.target.value })} /></div>
                <div><label className="label">Quantity</label><input className="field mt-1" type="number" min={1} required value={stockForm.quantity} onChange={(e) => setStockForm({ ...stockForm, quantity: Number(e.target.value) })} /></div>
              </div>
            </div>
            <button className="btn-primary mt-4 w-full" disabled={profile.role !== 'staff'}>Receive Batch</button>
          </form>
        </div>
        <section>
          {loading ? <EmptyState title="Loading stock..." /> : error ? <EmptyState title="Unable to load stock" detail={error} /> : (
            <div className="panel overflow-hidden">
              <table className="w-full text-sm">
                <thead className="table-head"><tr><th className="p-3">Medicine</th><th className="p-3">Stock</th><th className="p-3">Nearest Expiry</th><th className="p-3">Status</th></tr></thead>
                <tbody>{(stocks ?? []).map((stock) => <tr key={stock.id} className="border-t border-clinic-line"><td className="p-3 font-semibold">{stock.medicine_name}</td><td className="p-3">{stock.total_stock} {stock.unit_name}</td><td className="p-3">{stock.nearest_expiry ?? '-'}</td><td className="p-3"><Badge tone={stock.total_stock < stock.minimum_stock_level ? 'rose' : stock.expiring_soon_stock > 0 ? 'amber' : 'green'}>{stock.total_stock < stock.minimum_stock_level ? 'LOW' : stock.expiring_soon_stock > 0 ? 'EXPIRING' : 'OK'}</Badge></td></tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
