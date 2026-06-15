import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { listInvoices, stockSummary } from '../../services/clinic';

export function ReportsPage() {
  const invoices = useAsync(listInvoices, []);
  const stocks = useAsync(stockSummary, []);
  const invoiceRows = invoices.data ?? [];
  const dailyRevenue = invoiceRows.reduce((sum, invoice) => sum + Number(invoice.grand_total), 0);
  const corporateOutstanding = invoiceRows.filter((invoice) => invoice.payment_status === 'PENDING').reduce((sum, invoice) => sum + Number(invoice.grand_total), 0);

  return (
    <>
      <PageHeader title="Reports" description="Basic daily revenue, monthly revenue, medicine usage, and corporate balance views." />
      {invoices.loading || stocks.loading ? <EmptyState title="Loading reports..." /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="panel p-4"><h2 className="font-bold">Daily Revenue</h2><p className="mt-4 text-3xl font-bold">RM {dailyRevenue.toFixed(2)}</p></section>
          <section className="panel p-4"><h2 className="font-bold">Corporate Outstanding</h2><p className="mt-4 text-3xl font-bold">RM {corporateOutstanding.toFixed(2)}</p></section>
          <section className="panel p-4 lg:col-span-2"><h2 className="mb-3 font-bold">Medicine Usage and Stock</h2><div className="overflow-hidden rounded-md border border-clinic-line"><table className="w-full text-sm"><thead className="table-head"><tr><th className="p-3">Medicine</th><th className="p-3">Current Stock</th><th className="p-3">Expiring Soon</th></tr></thead><tbody>{(stocks.data ?? []).map((stock) => <tr key={stock.id} className="border-t border-clinic-line"><td className="p-3 font-semibold">{stock.medicine_name}</td><td className="p-3">{stock.total_stock} {stock.unit_name}</td><td className="p-3">{stock.expiring_soon_stock} {stock.unit_name}</td></tr>)}</tbody></table></div></section>
          <section className="panel p-4 lg:col-span-2"><h2 className="mb-3 font-bold">Corporate Outstanding Balances</h2><div className="overflow-hidden rounded-md border border-clinic-line"><table className="w-full text-sm"><thead className="table-head"><tr><th className="p-3">Company</th><th className="p-3">Amount</th></tr></thead><tbody>{invoiceRows.filter((invoice) => invoice.payment_status === 'PENDING').map((invoice) => <tr key={invoice.id} className="border-t border-clinic-line"><td className="p-3 font-semibold">{invoice.patients?.company_name ?? 'Unassigned'}</td><td className="p-3">RM {Number(invoice.grand_total).toFixed(2)}</td></tr>)}</tbody></table></div></section>
        </div>
      )}
    </>
  );
}
