import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ClipboardList, Plus, Truck } from 'lucide-react';
import { apiRequest } from '../api/v2Client';
import { formatDateTime, formatRwf } from '../utils/format';
import Pagination from './Pagination';

const STATUS_STYLE = {
  received: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  approved: 'border-blue-300 bg-blue-50 text-blue-800',
  cancelled: 'border-rose-300 bg-rose-50 text-rose-800',
  pending: 'border-amber-300 bg-amber-50 text-amber-800',
};

export default function SuppliersOrders({ branches, activeBranchId, userRole }) {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState('');
  const [showPoForm, setShowPoForm] = useState(false);
  const [poBranchId, setPoBranchId] = useState(activeBranchId || '');
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poProductId, setPoProductId] = useState('');
  const [poQty, setPoQty] = useState(20);
  const [poNotes, setPoNotes] = useState('');

  const canOrder = ['admin', 'manager', 'inventory_clerk'].includes(userRole);

  const loadData = useCallback(async () => {
    try {
      const [supRes, prodRes, poRes] = await Promise.all([
        apiRequest('/suppliers'),
        apiRequest('/products'),
        apiRequest('/purchase-orders'),
      ]);
      setSuppliers(supRes.suppliers || []);
      setProducts(prodRes.products || []);
      setOrders(poRes.purchaseOrders || []);
      if (!poSupplierId && supRes.suppliers?.length > 0) {
        setPoSupplierId(String(supRes.suppliers[0].id));
      }
      if (!poProductId && prodRes.products?.length > 0) {
        setPoProductId(String(prodRes.products[0].id));
      }
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [poProductId, poSupplierId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeBranchId) setPoBranchId(String(activeBranchId));
  }, [activeBranchId]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((po) => po.status === statusFilter);
  }, [orders, statusFilter]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  const handleCreatePo = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/purchase-orders', {
        method: 'POST',
        body: {
          branchId: Number(poBranchId),
          supplierId: Number(poSupplierId),
          notes: poNotes,
          items: [{ productId: Number(poProductId), quantity: Number(poQty) }],
        },
      });
      setShowPoForm(false);
      setPoNotes('');
      setCurrentPage(1);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await apiRequest(`/purchase-orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="px-3 py-2 bg-rose-50 border border-rose-300 text-rose-800 rounded text-xs font-medium">
          {error}
        </div>
      )}

      <div className="bg-white border border-zinc-200 rounded p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-zinc-700" />
            <h2 className="text-sm font-semibold text-zinc-950">Supplier Purchase Orders</h2>
          </div>
          <select
            aria-label="Filter purchase orders by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-8 px-2.5 border border-zinc-300 rounded text-xs bg-white text-zinc-800"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {canOrder && (
          <button
            type="button"
            onClick={() => setShowPoForm((v) => !v)}
            className="h-9 px-3.5 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {showPoForm ? 'Cancel' : 'New Purchase Order'}
          </button>
        )}
      </div>

      {showPoForm && canOrder && (
        <form onSubmit={handleCreatePo} className="bg-white border border-zinc-300 rounded p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={poBranchId}
            onChange={(e) => setPoBranchId(e.target.value)}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={poSupplierId}
            onChange={(e) => setPoSupplierId(e.target.value)}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={poProductId}
            onChange={(e) => setPoProductId(e.target.value)}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatRwf(p.cost_price)})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={poQty}
            onChange={(e) => setPoQty(e.target.value)}
            placeholder="Quantity"
            className="h-9 px-3 border border-zinc-300 rounded text-sm tabular-nums"
          />
          <button
            type="submit"
            className="h-9 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold"
          >
            Submit Order
          </button>
          <input
            type="text"
            value={poNotes}
            onChange={(e) => setPoNotes(e.target.value)}
            placeholder="Delivery notes (optional)..."
            className="sm:col-span-2 lg:col-span-5 h-9 px-3 border border-zinc-300 rounded text-sm"
          />
        </form>
      )}

      <div className="bg-white border border-zinc-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse min-w-[740px]">
            <thead className="bg-zinc-50 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th className="px-3 py-2.5">PO Number</th>
                <th className="px-3 py-2.5">Branch</th>
                <th className="px-3 py-2.5">Supplier</th>
                <th className="px-3 py-2.5">Items</th>
                <th className="px-3 py-2.5 text-right">Total Cost</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Created</th>
                {canOrder && <th className="px-3 py-2.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan={canOrder ? 8 : 7} className="px-4 py-8 text-center text-zinc-500 text-sm">
                    No purchase orders match the selected status.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-zinc-50">
                    <td className="px-3 py-2 font-mono text-xs font-semibold text-zinc-800 whitespace-nowrap">
                      {po.po_number}
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-700 whitespace-nowrap">{po.branch_name}</td>
                    <td className="px-3 py-2 text-xs text-zinc-700 whitespace-nowrap">{po.supplier_name}</td>
                    <td className="px-3 py-2 text-xs text-zinc-600">
                      {(po.items || []).map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                      {formatRwf(po.total_cost)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold uppercase border ${
                          STATUS_STYLE[po.status] || 'border-zinc-300 bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-500 whitespace-nowrap">{formatDateTime(po.created_at)}</td>
                    {canOrder && (
                      <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                        {po.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(po.id, 'approved')}
                            className="h-7 px-2.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium"
                          >
                            Approve
                          </button>
                        )}
                        {(po.status === 'pending' || po.status === 'approved') && (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(po.id, 'received')}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium"
                          >
                            <Check className="w-3 h-3" />
                            Receive
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredOrders.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 25, 50]}
          itemLabel="orders"
        />
      </div>

      <div className="bg-white border border-zinc-200 rounded overflow-hidden">
        <div className="px-3 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center gap-2">
          <Truck className="w-4 h-4 text-zinc-700" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            Approved Kigali Suppliers ({suppliers.length})
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
          {suppliers.map((s) => (
            <div key={s.id} className="p-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-zinc-500">{s.code}</span>
                <span className="text-[11px] font-medium text-zinc-600 tabular-nums">
                  {s.lead_time_days}d lead
                </span>
              </div>
              <div className="font-semibold text-sm text-zinc-950">{s.name}</div>
              <div className="text-blue-700 font-medium">{s.category}</div>
              <div className="text-zinc-600 pt-1">
                {s.contact_person} · {s.phone}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
