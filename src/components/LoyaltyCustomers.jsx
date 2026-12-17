import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, History, Search, UserPlus } from 'lucide-react';
import { apiRequest } from '../api/v2Client';
import { formatDateTime, formatRwf } from '../utils/format';
import Pagination from './Pagination';

const TIER_STYLE = {
  Gold: 'border-amber-300 bg-amber-50 text-amber-800',
  Silver: 'border-zinc-300 bg-zinc-100 text-zinc-800',
  Bronze: 'border-orange-300 bg-orange-50 text-orange-800',
};

export default function LoyaltyCustomers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [error, setError] = useState('');

  const loadCustomers = useCallback(async () => {
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiRequest(`/customers${q}`);
      setCustomers(res.customers || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return customers.slice(start, start + pageSize);
  }, [customers, currentPage, pageSize]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/customers', {
        method: 'POST',
        body: { fullName, phone, email },
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setShowForm(false);
      setCurrentPage(1);
      await loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  };

  const viewTransactions = async (customer) => {
    try {
      const res = await apiRequest(`/customers/${customer.id}/transactions`);
      setSelectedHistory({ customer, transactions: res.transactions || [] });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded p-3 flex flex-wrap gap-2.5 items-center justify-between">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search member name, phone, or V2 loyalty ID..."
            className="w-full h-9 pl-8 pr-3 border border-zinc-300 rounded text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-9 px-3.5 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          {showForm ? 'Close' : 'Enroll Member'}
        </button>
      </div>

      {error && (
        <div className="px-3 py-2 bg-rose-50 border border-rose-300 text-rose-800 rounded text-xs font-medium">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-zinc-300 rounded p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            placeholder="Customer Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <input
            required
            placeholder="Phone (+250 788 ...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <button
            type="submit"
            className="h-9 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold"
          >
            Save Member
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse min-w-[600px]">
              <thead className="bg-zinc-50 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider border-b border-zinc-200">
                <tr>
                  <th className="px-3 py-2.5">Member ID</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Tier</th>
                  <th className="px-3 py-2.5 text-right">Points</th>
                  <th className="px-3 py-2.5 text-right">Lifetime Spend</th>
                  <th className="px-3 py-2.5 text-right">Ledger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {paginatedCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 text-sm">
                      No loyalty members match your search.
                    </td>
                  </tr>
                ) : (
                  paginatedCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-zinc-50">
                      <td className="px-3 py-2 font-mono text-xs text-zinc-500 whitespace-nowrap">
                        {c.loyalty_code}
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-zinc-900">{c.full_name}</div>
                        <div className="text-xs text-zinc-500 font-mono">{c.phone}</div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold border ${
                            TIER_STYLE[c.tier] || 'border-zinc-300 bg-zinc-50 text-zinc-700'
                          }`}
                        >
                          {c.tier}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                        {c.points_balance} pts
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-zinc-800 tabular-nums whitespace-nowrap">
                        {formatRwf(c.total_spent)}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => viewTransactions(c)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium"
                        >
                          <History className="w-3.5 h-3.5" />
                          Ledger
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            totalItems={customers.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            pageSizeOptions={[10, 25, 50]}
            itemLabel="members"
          />
        </div>

        <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded overflow-hidden">
          <div className="px-3 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center gap-2">
            <Award className="w-4 h-4 text-zinc-700" />
            <h3 className="text-sm font-semibold text-zinc-950">Points Ledger</h3>
          </div>
          <div className="p-3">
            {!selectedHistory ? (
              <p className="text-xs text-zinc-500 py-8 text-center">
                Select &ldquo;Ledger&rdquo; on a customer row to view points activity.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-zinc-200">
                  <span className="font-semibold text-zinc-950">{selectedHistory.customer.full_name}</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {selectedHistory.customer.points_balance} pts
                  </span>
                </div>
                {selectedHistory.transactions.length === 0 ? (
                  <p className="text-xs text-zinc-500">No loyalty transactions recorded yet.</p>
                ) : (
                  <div className="divide-y divide-zinc-200 border border-zinc-200 rounded max-h-80 overflow-y-auto">
                    {selectedHistory.transactions.map((t) => (
                      <div key={t.id} className="p-2.5 text-xs">
                        <div className="flex justify-between font-semibold tabular-nums">
                          <span className={t.points >= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                            {t.points >= 0 ? `+${t.points}` : t.points} pts ({t.type})
                          </span>
                          <span className="text-zinc-400 font-normal">{formatDateTime(t.created_at)}</span>
                        </div>
                        <div className="text-zinc-600 mt-0.5">{t.description}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
