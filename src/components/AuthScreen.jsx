import { useState } from 'react';
import { Lock, Mail, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'HQ Admin', email: 'admin@freshmart-v2.rw', role: 'admin' },
  { label: 'Kimironko Manager', email: 'manager.km@freshmart-v2.rw', role: 'manager' },
  { label: 'Kigali Heights Cashier', email: 'cashier.kh@freshmart-v2.rw', role: 'cashier' },
  { label: 'Nyabugogo Clerk', email: 'inventory@freshmart-v2.rw', role: 'inventory_clerk' },
];

export default function AuthScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('FreshMartV2!2026');
    setError('');
  };

  return (
    <div className="min-h-screen bg-zinc-100 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl grid md:grid-cols-12 bg-white border border-zinc-300 rounded-md overflow-hidden">
        <div className="md:col-span-5 bg-slate-950 text-zinc-100 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  FreshMart-V2 · Kigali
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-white mt-0.5">
                  FreshMart V2
                </h1>
              </div>
              <span className="px-2 py-0.5 text-[11px] font-mono bg-slate-900 border border-slate-700 text-blue-400 rounded">
                POS / ERP
              </span>
            </div>

            <div className="space-y-2.5 text-xs text-zinc-300">
              <div className="flex items-start gap-2">
                <Store className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                <span>Branches: Kigali Heights, Kimironko, Nyabugogo</span>
              </div>
              <div className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                <span>Accounts are provisioned by Admin or Branch Manager</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-800">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2">
              Seeded Accounts (FreshMartV2!2026)
            </div>
            <div className="divide-y divide-slate-800 border border-slate-800 rounded bg-slate-900/60">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="w-full text-left px-3 py-2 hover:bg-slate-800 transition flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-zinc-100 truncate">{acc.label}</span>
                  <span className="font-mono text-[11px] text-zinc-400 shrink-0">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 flex flex-col justify-center">
          <div className="mb-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Branch Terminal Authentication
            </div>
            <h2 className="text-base font-semibold text-zinc-950 mt-0.5">Staff Sign In</h2>
          </div>

          {error && (
            <div className="mb-4 px-3 py-2 rounded bg-rose-50 border border-rose-300 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Staff Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-2.5 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@freshmart-v2.rw"
                  className="w-full h-9 pl-8 pr-3 border border-zinc-300 rounded text-sm text-zinc-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-2.5 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full h-9 pl-8 pr-3 border border-zinc-300 rounded text-sm text-zinc-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded text-sm transition flex items-center justify-center"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-zinc-500">
            New staff members start with default password{' '}
            <code className="font-mono bg-zinc-100 px-1 py-0.5 rounded border border-zinc-200 text-zinc-800">
              password123
            </code>{' '}
            after provisioning by an Admin or Manager.
          </p>
        </div>
      </div>
    </div>
  );
}
