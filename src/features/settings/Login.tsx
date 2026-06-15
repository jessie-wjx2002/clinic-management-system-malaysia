import { LockKeyhole, UserRound } from 'lucide-react';
import { FormEvent, useState } from 'react';

export function Login({ onLogin }: { onLogin: (username: string, pin: string) => Promise<void> }) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await onLogin(username, pin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-clinic-wash p-4">
      <form className="panel w-full max-w-sm p-6" onSubmit={submit}>
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Klinik GP</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in with clinic username and PIN.</p>
        </div>
        <label className="label" htmlFor="username">Username</label>
        <div className="relative mt-1">
          <UserRound className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input id="username" className="field pl-10" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <label className="label mt-4 block" htmlFor="pin">PIN</label>
        <div className="relative mt-1">
          <LockKeyhole className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input id="pin" className="field pl-10" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} required />
        </div>
        {error ? <p className="mt-3 rounded-md bg-rose-50 p-2 text-sm text-rose-700">{error}</p> : null}
        <button className="btn-primary mt-5 w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </main>
  );
}
