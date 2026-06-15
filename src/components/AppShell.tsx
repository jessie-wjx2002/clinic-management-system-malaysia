import { Activity, ClipboardList, FileText, LayoutDashboard, LogOut, Package, Pill, Settings, Users, WalletCards } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import type { UserProfile } from '../types/database';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/consultations', label: 'Consultations', icon: ClipboardList },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/dispensing', label: 'Dispensing', icon: Pill },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/reports', label: 'Reports', icon: WalletCards },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ profile, onSignOut }: { profile: UserProfile; onSignOut: () => void }) {
  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-clinic-line bg-white lg:fixed lg:inset-y-0 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center gap-3 border-b border-clinic-line px-4">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-clinic-mint text-white">
            <Activity size={22} />
          </div>
          <div>
            <p className="font-bold leading-tight">Klinik GP</p>
            <p className="text-xs text-slate-500">Clinic Management</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:block">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `mb-1 flex min-w-max items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold ${
                    isActive ? 'bg-teal-50 text-clinic-mint' : 'text-slate-600 hover:bg-slate-50'
                  }`
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="border-t border-clinic-line p-4 lg:absolute lg:bottom-0 lg:left-0 lg:right-0">
          <p className="text-sm font-semibold">{profile.full_name}</p>
          <p className="text-xs uppercase text-slate-500">{profile.role}</p>
          <button className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-600" onClick={onSignOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <main className="min-h-screen p-4 lg:ml-64 lg:p-6">
        <Outlet />
      </main>
    </div>
  );
}
