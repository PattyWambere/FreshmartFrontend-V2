import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, Store, TrendingUp } from 'lucide-react';
import { apiRequest } from '../api/v2Client';
import { formatDateTime, formatRwf } from '../utils/format';
import Pagination from './Pagination';

export default function SalesReports({ branches }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [branchId, setBranchId] = useState('all');
  const [daily, setDaily] = useState(null);
  const [branchStats, setBranchStats] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    try {
      const [dailyRes, branchRes, topRes, salesRes] = await Promise.all([
        apiRequest(`/reports/daily?date=${date}&branchId=${branchId}`),
        apiRequest(`/reports/branches?date=${date}`),
        apiRequest(`/reports/top-products?date=${date}&branchId=${branchId}`),
        apiRequest(`/sales?branchId=${branchId}&limit=100`),
      ]);
      setDaily(dailyRes);
      setBranchStats(branchRes.branches || []);
      setTopProducts(topRes.topProducts || []);
      setRecentSales(salesRes.sales || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [date, branchId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const paginatedSales = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return recentSales.slice(start, start + pageSize);
  }, [recentSales, currentPage, pageSize]);

  const handleExportCsv = async () => {
    try {
      const csvText = await apiRequest(`/reports/export?date=${date}`);
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `v2-freshmart-sales-${date}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const summary = daily?.summary || {};

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded p-3 flex flex-wrap gap-2.5 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm text-zinc-900"
          />
          <select
            value={branchId}
            onChange={(e) => {
              setBranchId(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white text-zinc-900"
          >
            <option value="all">All 3 Kigali Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          Export Daily CSV
        </button>
      </div>

      {error && (
        <div className="px-3 py-2 bg-rose-50 border border-rose-300 text-rose-800 rounded text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-zinc-200 rounded divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Daily Revenue
          </div>
          <div className="text-xl sm:text-2xl font-bold text-zinc-950 mt-1 tabular-nums">
            {formatRwf(summary.total_revenue)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Transactions
          </div>
          <div className="text-xl sm:text-2xl font-bold text-zinc-950 mt-1 tabular-nums">
            {summary.transaction_count ?? 0}
          </div>
        </div>
        <div className="p-4 border-t sm:border-t-0 border-zinc-200">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Average Basket
          </div>
          <div className="text-xl sm:text-2xl font-bold text-zinc-950 mt-1 tabular-nums">
            {formatRwf(summary.avg_basket)}
          </div>
        </div>
        <div className="p-4 border-t sm:border-t-0 border-zinc-200">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Low-Stock SKUs
          </div>
          <div
            className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${
              (summary.low_stock_count ?? 0) > 0 ? 'text-amber-700' : 'text-zinc-950'
            }`}
          >
            {summary.low_stock_count ?? 0}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded overflow-hidden">
          <div className="px-3 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center gap-2">
            <Store className="w-4 h-4 text-zinc-700" />
            <h3 className="text-sm font-semibold text-zinc-950">Kigali Branch Performance ({date})</h3>
          </div>
          <div className="divide-y divide-zinc-200">
            {branchStats.map((b) => (
              <div key={b.id} className="px-3 py-2.5 flex items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-medium text-zinc-900">{b.name}</div>
                  <div className="text-xs text-zinc-500 font-mono tabular-nums">
                    {b.code} · {b.transaction_count} sales
                  </div>
                </div>
                <div className="font-semibold text-zinc-950 tabular-nums">{formatRwf(b.total_revenue)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded overflow-hidden">
          <div className="px-3 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-zinc-700" />
            <h3 className="text-sm font-semibold text-zinc-950">Top Selling Products</h3>
          </div>
          {topProducts.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">No sales recorded for {date}.</p>
          ) : (
            <div className="divide-y divide-zinc-200">
              {topProducts.map((p) => (
                <div key={p.id} className="px-3 py-2 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-zinc-900 truncate">{p.name}</div>
                    <div className="text-xs text-zinc-500 font-mono tabular-nums">
                      {p.sku} · {p.units_sold} units
                    </div>
                  </div>
                  <div className="font-semibold text-zinc-950 tabular-nums shrink-0">
                    {formatRwf(p.revenue)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded overflow-hidden">
        <div className="px-3 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-zinc-700" />
          <h3 className="text-sm font-semibold text-zinc-950">Recent V2 Receipts</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse min-w-[640px]">
            <thead className="bg-zinc-50 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th className="px-3 py-2.5">Receipt</th>
                <th className="px-3 py-2.5">Branch</th>
                <th className="px-3 py-2.5">Cashier</th>
                <th className="px-3 py-2.5">Tender</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {paginatedSales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 text-sm">
                    No sales transactions yet. Complete a sale in the POS tab to see receipts here.
                  </td>
                </tr>
              ) : (
                paginatedSales.map((s) => (
                  <tr key={s.id} className="hover:bg-zinc-50">
                    <td className="px-3 py-2 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                      {s.receipt_number}
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-700 whitespace-nowrap">{s.branch_name}</td>
                    <td className="px-3 py-2 text-xs text-zinc-700 whitespace-nowrap">{s.cashier_name}</td>
                    <td className="px-3 py-2 uppercase text-xs font-mono text-zinc-700 whitespace-nowrap">
                      {s.payment_method}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                      {formatRwf(s.total_amount)}
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-500 whitespace-nowrap">
                      {formatDateTime(s.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={recentSales.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 25, 50]}
          itemLabel="receipts"
        />
      </div>
    </div>
  );
}
