import { AlertTriangle, CalendarDays, Clock, DollarSign, FileClock } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { dashboardStats } from '../../services/clinic';

export function Dashboard() {
  const { data, loading, error } = useAsync(dashboardStats, []);

  if (loading) return <PageHeader title="Dashboard" description="Loading clinic activity..." />;
  if (error || !data) return <EmptyState title="Unable to load dashboard" detail={error ?? undefined} />;

  const cards = [
    { label: "Today's Consultations", value: data.todayConsultations, icon: CalendarDays, tone: 'blue' },
    { label: "Today's Revenue", value: `RM ${data.todayRevenue.toFixed(2)}`, icon: DollarSign, tone: 'green' },
    { label: 'Pending Corporate Invoices', value: data.pendingCorporate, icon: FileClock, tone: 'amber' },
    { label: 'Low Stock Medicines', value: data.lowStock.length, icon: AlertTriangle, tone: 'rose' },
  ] as const;

  return (
    <>
      <PageHeader title="Dashboard" description="Operational view for consultations, revenue, billing, and stock risk." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="panel p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">{card.label}</p>
                <Icon size={20} className="text-slate-400" />
              </div>
              <p className="mt-4 text-3xl font-bold">{card.value}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="panel p-4">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle size={18} className="text-clinic-rose" />
            <h2 className="font-bold">Low Stock Medicines</h2>
          </div>
          {data.lowStock.length ? (
            <div className="space-y-2">
              {data.lowStock.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-md border border-clinic-line p-3">
                  <span className="font-semibold">{item.medicine_name}</span>
                  <Badge tone="rose">{item.total_stock} {item.unit_name}</Badge>
                </div>
              ))}
            </div>
          ) : <EmptyState title="No low stock medicines" />}
        </section>
        <section className="panel p-4">
          <div className="mb-3 flex items-center gap-2">
            <Clock size={18} className="text-clinic-amber" />
            <h2 className="font-bold">Expiring Within 90 Days</h2>
          </div>
          {data.expiringSoon.length ? (
            <div className="space-y-2">
              {data.expiringSoon.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-md border border-clinic-line p-3">
                  <span className="font-semibold">{item.medicine_name}</span>
                  <Badge tone="amber">{item.expiring_soon_stock} {item.unit_name}</Badge>
                </div>
              ))}
            </div>
          ) : <EmptyState title="No near-expiry stock" />}
        </section>
      </div>
    </>
  );
}
