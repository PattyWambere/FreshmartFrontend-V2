import { useCallback, useEffect, useMemo, useState } from 'react';
import { PackagePlus, PlusCircle, Search } from 'lucide-react';
import { apiRequest } from '../api/v2Client';
import { formatRwf } from '../utils/format';
import Pagination from './Pagination';

export default function InventoryManager({ branches, userRole }) {
  const [inventory, setInventory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [branchFilter, setBranchFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'Dairy & Beverages',
    unit: 'pcs',
    costPrice: '',
    sellingPrice: '',
    reorderLevel: 15,
    supplierId: '',
    initialStock: 25,
  });

  const canModify = ['admin', 'manager', 'inventory_clerk'].includes(userRole);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, supRes] = await Promise.all([
        apiRequest(`/inventory?branchId=${branchFilter}&lowStockOnly=${lowStockOnly}`),
        apiRequest('/suppliers'),
      ]);
      setInventory(invRes.inventory || []);
      setSuppliers(supRes.suppliers || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [branchFilter, lowStockOnly]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (row) =>
        row.product_name.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q)
    );
  }, [inventory, search]);

  const paginatedInventory = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInventory.slice(start, start + pageSize);
  }, [filteredInventory, currentPage, pageSize]);

  const adjustStock = async (branchId, productId, delta) => {
    try {
      await apiRequest('/inventory/adjust', {
        method: 'POST',
        body: { branchId, productId, delta },
      });
      await loadInventory();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/products', {
        method: 'POST',
        body: {
          ...newProd,
          costPrice: Number(newProd.costPrice),
          sellingPrice: Number(newProd.sellingPrice),
          reorderLevel: Number(newProd.reorderLevel),
          supplierId: newProd.supplierId ? Number(newProd.supplierId) : null,
          initialStock: Number(newProd.initialStock),
        },
      });
      setShowNewProduct(false);
      setNewProd({
        sku: '',
        barcode: '',
        name: '',
        category: 'Dairy & Beverages',
        unit: 'pcs',
        costPrice: '',
        sellingPrice: '',
        reorderLevel: 15,
        supplierId: '',
        initialStock: 25,
      });
      setCurrentPage(1);
      await loadInventory();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded p-3 flex flex-wrap gap-2.5 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-zinc-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Filter SKU, product, category..."
              className="w-full h-9 pl-8 pr-3 border border-zinc-300 rounded text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white text-zinc-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Kigali Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer px-2 h-9 border border-zinc-200 rounded bg-zinc-50">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked);
                setCurrentPage(1);
              }}
              className="rounded text-blue-700 focus:ring-blue-600"
            />
            Low-stock only
          </label>
        </div>

        {canModify && (
          <button
            type="button"
            onClick={() => setShowNewProduct((v) => !v)}
            className="h-9 px-3.5 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <PackagePlus className="w-4 h-4" />
            {showNewProduct ? 'Close Form' : 'Add Product'}
          </button>
        )}
      </div>

      {error && (
        <div className="px-3 py-2 bg-rose-50 border border-rose-300 text-rose-800 rounded text-xs font-medium">
          {error}
        </div>
      )}

      {showNewProduct && canModify && (
        <form onSubmit={handleCreateProduct} className="bg-white border border-zinc-300 rounded p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            required
            placeholder="SKU (e.g. V2-SKU-2001)"
            value={newProd.sku}
            onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <input
            required
            placeholder="Product Name"
            value={newProd.name}
            onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <input
            placeholder="Barcode (Optional)"
            value={newProd.barcode}
            onChange={(e) => setNewProd({ ...newProd, barcode: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <input
            required
            placeholder="Category"
            value={newProd.category}
            onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm"
          />
          <input
            required
            type="number"
            min="0"
            placeholder="Cost Price (RWF)"
            value={newProd.costPrice}
            onChange={(e) => setNewProd({ ...newProd, costPrice: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm tabular-nums"
          />
          <input
            required
            type="number"
            min="0"
            placeholder="Selling Price (RWF)"
            value={newProd.sellingPrice}
            onChange={(e) => setNewProd({ ...newProd, sellingPrice: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm tabular-nums"
          />
          <select
            value={newProd.supplierId}
            onChange={(e) => setNewProd({ ...newProd, supplierId: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm bg-white"
          >
            <option value="">Select Supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            placeholder="Initial Stock per Branch"
            value={newProd.initialStock}
            onChange={(e) => setNewProd({ ...newProd, initialStock: e.target.value })}
            className="h-9 px-3 border border-zinc-300 rounded text-sm tabular-nums"
          />
          <button
            type="submit"
            className="h-9 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            Save Product
          </button>
        </form>
      )}

      <div className="bg-white border border-zinc-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse min-w-[680px]">
            <thead className="bg-zinc-50 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Branch</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5 text-right">Selling Price</th>
                <th className="px-3 py-2.5 text-right">On Hand</th>
                {canModify && <th className="px-3 py-2.5 text-right">Adjust</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {loading ? (
                <tr>
                  <td colSpan={canModify ? 7 : 6} className="px-4 py-8 text-center text-zinc-500 text-xs font-mono">
                    Loading branch inventory...
                  </td>
                </tr>
              ) : paginatedInventory.length === 0 ? (
                <tr>
                  <td colSpan={canModify ? 7 : 6} className="px-4 py-8 text-center text-zinc-500 text-sm">
                    No inventory records match your current filter.
                  </td>
                </tr>
              ) : (
                paginatedInventory.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-50">
                    <td className="px-3 py-2 font-mono text-xs text-zinc-500 whitespace-nowrap">{row.sku}</td>
                    <td className="px-3 py-2 font-medium text-zinc-900">{row.product_name}</td>
                    <td className="px-3 py-2 text-xs text-zinc-600 whitespace-nowrap">{row.branch_name}</td>
                    <td className="px-3 py-2 text-xs text-zinc-500 whitespace-nowrap">{row.category}</td>
                    <td className="px-3 py-2 text-right font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                      {formatRwf(row.selling_price)}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            row.is_low_stock ? 'bg-amber-500' : 'bg-emerald-600'
                          }`}
                        />
                        <span className={row.is_low_stock ? 'text-amber-800 font-semibold' : 'text-zinc-900'}>
                          {row.quantity} {row.unit}
                        </span>
                      </span>
                    </td>
                    {canModify && (
                      <td className="px-3 py-2 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => adjustStock(row.branch_id, row.product_id, 10)}
                          className="h-7 px-2 rounded border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium tabular-nums"
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStock(row.branch_id, row.product_id, -1)}
                          className="h-7 px-2 rounded border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium tabular-nums"
                        >
                          -1
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredInventory.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 25, 50]}
          itemLabel="inventory rows"
        />
      </div>
    </div>
  );
}
