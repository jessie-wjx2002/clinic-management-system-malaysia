import { PageHeader } from '../../components/PageHeader';
import type { UserProfile } from '../../types/database';

export function SettingsPage({ profile }: { profile: UserProfile }) {
  return (
    <>
      <PageHeader title="Settings" description="Clinic account and deployment configuration." />
      <div className="panel max-w-2xl p-4">
        <h2 className="font-bold">Current User</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="label">Name</dt><dd className="mt-1 font-semibold">{profile.full_name}</dd></div>
          <div><dt className="label">Username</dt><dd className="mt-1 font-semibold">{profile.username}</dd></div>
          <div><dt className="label">Role</dt><dd className="mt-1 font-semibold uppercase">{profile.role}</dd></div>
          <div><dt className="label">Status</dt><dd className="mt-1 font-semibold">{profile.active ? 'Active' : 'Inactive'}</dd></div>
        </dl>
      </div>
    </>
  );
}
