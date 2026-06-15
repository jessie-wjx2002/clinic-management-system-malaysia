import { Printer } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { listInvoices } from '../../services/clinic';

export function InvoicesPage() {
  const { data, loading, error } = useAsync(listInvoices, []);

  return (
    <>
      <PageHeader title="Invoices" description="Review generated cash and corporate invoices." />
      {loading ? <EmptyState title="Loading invoices..." /> : error ? <EmptyState title="Unable to load invoices" detail={error} /> : (
        <div className="grid gap-4">
          {(data ?? []).map((invoice) => (
            <article key={invoice.id} className="panel p-4 print:border-0 print:shadow-none">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div><h2 className="text-lg font-bold">{invoice.invoice_number}</h2><p className="text-sm text-slate-500">{new Date(invoice.created_at).toLocaleString()}</p></div>
                <div className="flex gap-2"><Badge tone={invoice.invoice_type === 'CORPORATE' ? 'blue' : 'green'}>{invoice.invoice_type}</Badge><Badge tone={invoice.payment_status === 'PAID' ? 'green' : 'amber'}>{invoice.payment_status}</Badge><button className="btn-secondary h-8 px-2" onClick={() => window.print()}><Printer size={16} /></button></div>
              </div>
              <div className="mt-4 overflow-hidden rounded-md border border-clinic-line">
                <table className="w-full text-sm">
                  <thead className="table-head"><tr><th className="p-3">Item</th><th className="p-3">Qty</th><th className="p-3">Unit Price</th><th className="p-3">Line Total</th></tr></thead>
                  <tbody>{invoice.invoice_items?.map((item, index) => <tr key={`${invoice.id}-${index}`} className="border-t border-clinic-line"><td className="p-3 font-semibold">{item.item_name}</td><td className="p-3">{item.quantity}</td><td className="p-3">RM {Number(item.unit_price).toFixed(2)}</td><td className="p-3">RM {Number(item.line_total).toFixed(2)}</td></tr>)}</tbody>
                </table>
              </div>
              <div className="mt-4 text-right"><p className="text-sm text-slate-500">Grand Total</p><p className="text-2xl font-bold">RM {Number(invoice.grand_total).toFixed(2)}</p></div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
