import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  LayoutGrid,
  List,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../api/v2Client';
import { formatDateTime, formatRwf } from '../utils/format';
import Pagination from './Pagination';

export default function PosTerminal({ branches, activeBranchId, onSaleCompleted }) {
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('momo');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);

  const searchInputRef = useRef(null);
  const cartPanelRef = useRef(null);

  const loadPosData = useCallback(async () => {
    if (!activeBranchId) return;
    setLoading(true);
    try {
      const [invRes, custRes] = await Promise.all([
        apiRequest(`/inventory?branchId=${activeBranchId}`),
        apiRequest('/customers'),
      ]);
      setInventory(invRes.inventory || []);
      setCustomers(custRes.customers || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeBranchId]);

  useEffect(() => {
    setCart([]);
    setRedeemPoints(0);
    setCurrentPage(1);
    loadPosData();
  }, [loadPosData]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'SELECT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(inventory.map((i) => i.category)));
    return ['all', ...unique];
  }, [inventory]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesQuery =
        !q ||
        item.product_name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.barcode || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [inventory, search, categoryFilter]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const addToCart = useCallback((item) => {
    if (item.quantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === item.product_id);
      if (existing) {
        if (existing.quantity >= item.quantity) return prev;
        return prev.map((c) =>
          c.productId === item.product_id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          productId: item.product_id,
          name: item.product_name,
          sku: item.sku,
          unitPrice: Number(item.selling_price),
          maxStock: item.quantity,
          quantity: 1,
        },
      ];
    });
  }, []);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault();
      const q = search.trim().toLowerCase();
      const exactMatch = filteredItems.find(
        (i) => i.sku.toLowerCase() === q || (i.barcode || '').toLowerCase() === q
      );
      const target = exactMatch || filteredItems.find((i) => i.quantity > 0);
      if (target && target.quantity > 0) {
        addToCart(target);
        if (exactMatch) setSearch('');
      }
    }
  };

  const updateCartQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const next = c.quantity + delta;
          if (next > c.maxStock) return c;
          return { ...c, quantity: next };
        })
        .filter((c) => c.quantity > 0)
    );
  };

  const selectedCustomer = customers.find((c) => String(c.id) === String(selectedCustomerId));
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);
  const maxRedeemablePoints = selectedCustomer
    ? Math.min(selectedCustomer.points_balance, Math.floor(subtotal / 10))
    : 0;
  const effectivePoints = Math.min(Math.max(0, Number(redeemPoints) || 0), maxRedeemablePoints);
  const discount = effectivePoints * 10;
  const total = Math.max(0, subtotal - discount);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/sales', {
        method: 'POST',
        body: {
          branchId: Number(activeBranchId),
          customerId: selectedCustomerId ? Number(selectedCustomerId) : null,
          paymentMethod,
          redeemPoints: effectivePoints,
          items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        },
      });
      setLastReceipt(res.sale);
      setCart([]);
      setSelectedCustomerId('');
      setRedeemPoints(0);
      await loadPosData();
      if (onSaleCompleted) onSaleCompleted();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeBranchName = branches.find((b) => String(b.id) === String(activeBranchId))?.name || 'Branch';

  return (
    <div className="space-y-3">
      {cart.length > 0 && (
        <div className="lg:hidden sticky top-0 z-20 bg-slate-950 text-white border border-slate-800 rounded px-3 py-2 flex items-center justify-between gap-2">
          <div className="text-xs tabular-nums">
            <span className="font-semibold">{totalUnits} items</span> ·{' '}
            <span className="font-bold">{formatRwf(total)}</span>
          </div>
          <button
            type="button"
            onClick={() => cartPanelRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 rounded text-xs font-semibold"
          >
            Checkout Rail
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-8 bg-white border border-zinc-200 rounded overflow-hidden">
          <div className="p-3 border-b border-zinc-200 bg-zinc-50 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-2.5 top-2.5" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Scan barcode, SKU, or search product (press / to focus, Enter to add)..."
                  className="w-full h-9 pl-8 pr-3 bg-white border border-zinc-300 rounded text-sm text-zinc-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 border border-zinc-300 bg-white rounded p-0.5 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Dense list view"
                  className={`h-7 px-2 rounded-sm flex items-center gap-1 text-xs font-medium transition ${
                    viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Compact grid view"
                  className={`h-7 px-2 rounded-sm flex items-center gap-1 text-xs font-medium transition ${
                    viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 h-7 rounded text-xs font-medium whitespace-nowrap border transition shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="m-3 px-3 py-2 bg-rose-50 border border-rose-300 text-rose-800 rounded text-xs font-medium">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-8 text-center text-zinc-500 text-xs font-mono">
              Loading {activeBranchName} inventory...
            </div>
          ) : paginatedItems.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-sm">
              No matching products found in {activeBranchName}.
            </div>
          ) : viewMode === 'list' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Stock</th>
                    <th className="px-3 py-2 text-right">Unit Price</th>
                    <th className="px-3 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-sm">
                  {paginatedItems.map((item) => {
                    const outOfStock = item.quantity <= 0;
                    const inCart = cart.find((c) => c.productId === item.product_id)?.quantity || 0;
                    return (
                      <tr
                        key={item.id}
                        className={`${outOfStock ? 'bg-zinc-50 text-zinc-400' : 'hover:bg-zinc-50'}`}
                      >
                        <td className="px-3 py-2 font-mono text-xs text-zinc-500 whitespace-nowrap">
                          {item.sku}
                        </td>
                        <td className="px-3 py-2 font-medium text-zinc-900">
                          {item.product_name}
                        </td>
                        <td className="px-3 py-2 text-xs text-zinc-500 whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <span className="inline-flex items-center justify-end gap-1.5 text-xs tabular-nums">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                outOfStock
                                  ? 'bg-rose-600'
                                  : item.is_low_stock
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-600'
                              }`}
                            />
                            <span className={outOfStock ? 'text-rose-700 font-medium' : 'text-zinc-800 font-medium'}>
                              {item.quantity} {item.unit}
                            </span>
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                          {formatRwf(item.selling_price)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={outOfStock || inCart >= item.quantity}
                            onClick={() => addToCart(item)}
                            className="h-7 px-2.5 rounded bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-200 disabled:text-zinc-500 text-white text-xs font-medium transition"
                          >
                            {inCart > 0 ? `+ Add (${inCart})` : '+ Add'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              {paginatedItems.map((item) => {
                const outOfStock = item.quantity <= 0;
                const inCart = cart.find((c) => c.productId === item.product_id)?.quantity || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={outOfStock || inCart >= item.quantity}
                    onClick={() => addToCart(item)}
                    className={`text-left p-2.5 rounded border transition flex flex-col justify-between gap-2 ${
                      outOfStock
                        ? 'bg-zinc-50 border-zinc-200 text-zinc-400 cursor-not-allowed'
                        : 'bg-white border-zinc-200 hover:border-blue-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-zinc-500">{item.sku}</span>
                      <span className="inline-flex items-center gap-1 font-medium tabular-nums text-zinc-700">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            outOfStock ? 'bg-rose-600' : item.is_low_stock ? 'bg-amber-500' : 'bg-emerald-600'
                          }`}
                        />
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                    <div className="font-medium text-sm text-zinc-900 leading-tight">
                      {item.product_name}
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-zinc-100 text-xs">
                      <span className="font-semibold text-zinc-950 tabular-nums">
                        {formatRwf(item.selling_price)}
                      </span>
                      <span className="text-blue-700 font-medium">
                        {inCart > 0 ? `In basket: ${inCart}` : '+ Add'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <Pagination
            totalItems={filteredItems.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            pageSizeOptions={[12, 24, 36]}
            itemLabel="items"
          />
        </section>

        <aside
          ref={cartPanelRef}
          className="lg:col-span-4 bg-white border border-zinc-200 rounded overflow-hidden lg:sticky lg:top-4"
        >
          <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-zinc-700" />
              <h2 className="text-sm font-semibold text-zinc-950">Checkout Basket</h2>
            </div>
            <span className="text-[11px] font-mono text-zinc-600 bg-white border border-zinc-300 px-2 py-0.5 rounded truncate max-w-[160px]">
              {activeBranchName}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-zinc-400 text-xs border border-dashed border-zinc-200 rounded">
                Basket empty. Select items or press Enter on an SKU match.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 border border-zinc-200 rounded max-h-64 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.productId} className="px-2.5 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-zinc-900 truncate">{item.name}</div>
                      <div className="text-zinc-500 tabular-nums">
                        {formatRwf(item.unitPrice)} × {item.quantity} ={' '}
                        <span className="font-semibold text-zinc-900">
                          {formatRwf(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, -1)}
                        className="w-7 h-7 rounded border border-zinc-300 bg-zinc-50 hover:bg-zinc-200 flex items-center justify-center"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, 1)}
                        className="w-7 h-7 rounded border border-zinc-300 bg-zinc-50 hover:bg-zinc-200 flex items-center justify-center"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((c) => c.productId !== item.productId))}
                        className="w-7 h-7 rounded text-rose-600 hover:bg-rose-50 flex items-center justify-center ml-0.5"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-zinc-200">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Loyalty Member
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    setSelectedCustomerId(e.target.value);
                    setRedeemPoints(0);
                  }}
                  className="w-full h-9 px-2.5 border border-zinc-300 rounded text-xs bg-white text-zinc-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.tier} · {c.points_balance} pts)
                    </option>
                  ))}
                </select>
              </div>

              {selectedCustomer && selectedCustomer.points_balance > 0 && cart.length > 0 && (
                <div className="bg-zinc-50 border border-zinc-200 rounded p-2.5">
                  <div className="flex justify-between text-[11px] font-medium text-zinc-700 mb-1 tabular-nums">
                    <span>Redeem Points (1 pt = 10 RWF)</span>
                    <span>Max: {maxRedeemablePoints}</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={maxRedeemablePoints}
                    value={redeemPoints}
                    onChange={(e) => setRedeemPoints(Number(e.target.value))}
                    className="w-full h-8 px-2 border border-zinc-300 rounded text-xs bg-white tabular-nums"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Tender Method</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'momo', label: 'MoMo', icon: Smartphone },
                    { id: 'cash', label: 'Cash', icon: Banknote },
                    { id: 'card', label: 'Card', icon: CreditCard },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`h-9 px-2 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                          paymentMethod === pm.id
                            ? 'border-blue-700 bg-blue-50 text-blue-800'
                            : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {pm.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded p-3 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal ({totalUnits} units)</span>
                  <span>{formatRwf(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-blue-700">
                    <span>Loyalty Discount ({effectivePoints} pts)</span>
                    <span>-{formatRwf(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-zinc-950 text-sm pt-1.5 border-t border-zinc-200">
                  <span>Total Due</span>
                  <span>{formatRwf(total)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || submitting}
                onClick={handleCheckout}
                className="w-full h-10 bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-300 disabled:text-zinc-500 text-white font-semibold rounded text-sm transition flex items-center justify-center gap-2 tabular-nums"
              >
                <Receipt className="w-4 h-4" />
                {submitting ? 'Processing...' : `Complete Sale · ${formatRwf(total)}`}
              </button>
            </div>

            {lastReceipt && (
              <div className="p-3 bg-zinc-50 border border-zinc-300 rounded text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-zinc-950 font-mono">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{lastReceipt.receipt_number}</span>
                </div>
                <div className="text-zinc-600">
                  {lastReceipt.branch_name} · {formatDateTime(lastReceipt.created_at)}
                </div>
                <div className="text-zinc-900 font-medium tabular-nums">
                  {formatRwf(lastReceipt.total_amount)} via {lastReceipt.payment_method.toUpperCase()}
                  {lastReceipt.points_earned > 0 ? ` (+${lastReceipt.points_earned} pts)` : ''}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
