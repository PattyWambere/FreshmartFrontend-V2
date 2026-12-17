import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Shield, UserPlus } from 'lucide-react';
import { apiRequest } from '../api/v2Client';
import { formatDateTime } from '../utils/format';
import Pagination from './Pagination';

const ROLE_OPTIONS_ADMIN = [
  { value: 'cashier', label: 'Cashier' },
  { value: 'inventory_clerk', label: 'Inventory Clerk' },
  { value: 'manager', label: 'Branch Manager' },
  { value: 'admin', label: 'HQ Admin' },
];

const ROLE_OPTIONS_MANAGER = [
  { value: 'cashier', label: 'Cashier' },
  { value: 'inventory_clerk', label: 'Inventory Clerk' },
  { value: 'manager', label: 'Branch Manager' },
];

export default function StaffManager({ branches, currentUser }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('cashier');
  const [branchId, setBranchId] = useState('');
  const [password, setPassword] = useState('password123');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const roleOptions = currentUser.role === 'admin' ? ROLE_OPTIONS_ADMIN : ROLE_OPTIONS_MANAGER;

  useEffect(() => {
    if (!branchId && branches.length > 0) {
      setBranchId(String(currentUser.branchId || branches[0].id));
    }
  }, [branches, branchId, currentUser.branchId]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/auth/users');
      setUsers(res.users || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.branchName || '').toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const handleRegisterStaff = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest('/auth/users', {
        method: 'POST',
        body: {
          fullName,
          email,
          role,
          branchId: branchId ? Number(branchId) : null,
          password: password.trim() || 'password123',
        },
      });
      setNotice(
        `Registered ${res.user.fullName} (${res.user.role}) with ${
          password.trim() && password.trim() !== 'password123'
            ? 'custom password'
            : 'default password: password123'
        }.`
      );
      setFullName('');
      setEmail('');
      setRole('cashier');
      setPassword('password123');
      setShowForm(false);
      setCurrentPage(1);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleUserStatus = async (staff) => {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/auth/users/${staff.id}/status`, {
        method: 'PATCH',
        body: { isActive: !staff.isActive },
      });
      await loadUsers();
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
              placeholder="Search staff name, email, branch..."
              className="w-full h-9 pl-8 pr-3 border border-zinc-300 rounded text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter staff by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white text-zinc-900"
          >
            <option value="all">All Roles</option>
            <option value="admin">HQ Admin</option>
            <option value="manager">Manager</option>
            <option value="cashier">Cashier</option>
            <option value="inventory_clerk">Inventory Clerk</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-9 px-3.5 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'Register Staff'}
        </button>
      </div>

      {notice && (
        <div className="px-3 py-2 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded text-xs font-medium">
          {notice}
        </div>
      )}

      {error && (
        <div className="px-3 py-2 bg-rose-50 border border-rose-300 text-rose-800 rounded text-xs font-medium">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleRegisterStaff}
          className="bg-white border border-zinc-300 rounded p-4 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <Shield className="w-4 h-4 text-blue-700" />
              <span>Provision Staff Account (Default password: password123)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-9 px-3 border border-zinc-300 rounded text-sm"
            />
            <input
              required
              type="email"
              placeholder="Staff Email (@freshmart-v2.rw)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 px-3 border border-zinc-300 rounded text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white"
            >
              {roleOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="h-9 px-2.5 border border-zinc-300 rounded text-sm bg-white"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="password123"
              className="h-9 px-3 border border-zinc-300 rounded text-sm font-mono"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-semibold"
            >
              Create Staff Account
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-zinc-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse min-w-[680px]">
            <thead className="bg-zinc-50 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th className="px-3 py-2.5">Staff Member</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Branch</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Created</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-zinc-500 text-xs font-mono">
                    Loading staff directory...
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-zinc-500 text-sm">
                    No staff accounts match your filter.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const cannotEdit =
                    u.id === currentUser.id || (currentUser.role === 'manager' && u.role === 'admin');
                  return (
                    <tr key={u.id} className="hover:bg-zinc-50">
                      <td className="px-3 py-2 font-medium text-zinc-900 whitespace-nowrap">
                        {u.fullName}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-zinc-600 whitespace-nowrap">
                        {u.email}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-mono border border-zinc-300 bg-zinc-50 text-zinc-800">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-zinc-700 whitespace-nowrap">
                        {u.branchName || 'HQ / All Branches'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.isActive ? 'bg-emerald-600' : 'bg-zinc-400'
                            }`}
                          />
                          <span className={u.isActive ? 'text-zinc-900 font-medium' : 'text-zinc-500'}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-zinc-500 whitespace-nowrap">
                        {formatDateTime(u.createdAt)}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={cannotEdit}
                          onClick={() => toggleUserStatus(u)}
                          className="h-7 px-2.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:pointer-events-none text-zinc-800 text-xs font-medium"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredUsers.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 25, 50]}
          itemLabel="staff"
        />
      </div>
    </div>
  );
}
