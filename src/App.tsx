import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { EmptyState } from './components/EmptyState';
import { ConsultationsPage } from './features/consultations/ConsultationsPage';
import { Dashboard } from './features/dashboard/Dashboard';
import { DispensingPage } from './features/dispensing/DispensingPage';
import { InventoryPage } from './features/inventory/InventoryPage';
import { InvoicesPage } from './features/invoices/InvoicesPage';
import { PatientsPage } from './features/patients/PatientsPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { Login } from './features/settings/Login';
import { SettingsPage } from './features/settings/SettingsPage';
import { getCurrentProfile, signInWithUsernamePin, signOut } from './services/auth';
import type { UserProfile } from './types/database';

export function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupError, setSetupError] = useState<string | null>(null);

  async function loadProfile() {
    setLoading(true);
    try {
      setProfile(await getCurrentProfile());
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'Unable to load current user');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
  }, []);

  async function handleLogin(username: string, pin: string) {
    await signInWithUsernamePin(username, pin);
    await loadProfile();
  }

  async function handleSignOut() {
    await signOut();
    setProfile(null);
  }

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-clinic-wash p-4"><EmptyState title="Loading clinic workspace..." /></div>;
  }

  if (!profile) {
    return setupError ? (
      <div className="grid min-h-screen place-items-center bg-clinic-wash p-4">
        <div className="panel max-w-lg p-6">
          <h1 className="text-xl font-bold">Supabase setup required</h1>
          <p className="mt-2 text-sm text-slate-600">{setupError}</p>
          <p className="mt-3 text-sm text-slate-500">Check `.env` values and apply `supabase/migrations/001_clinic_schema.sql`.</p>
        </div>
      </div>
    ) : <Login onLogin={handleLogin} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell profile={profile} onSignOut={handleSignOut} />}>
          <Route index element={<Dashboard />} />
          <Route path="patients" element={<PatientsPage />} />
          <Route path="consultations" element={<ConsultationsPage profile={profile} />} />
          <Route path="inventory" element={<InventoryPage profile={profile} />} />
          <Route path="dispensing" element={<DispensingPage profile={profile} />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage profile={profile} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
