import { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Boxes,
  LogOut,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { apiRequest } from './api/v2Client';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthScreen from './components/AuthScreen';
import PosTerminal from './components/PosTerminal';
import InventoryManager from './components/InventoryManager';
import SuppliersOrders from './components/SuppliersOrders';
import LoyaltyCustomers from './components/LoyaltyCustomers';
import SalesReports from './components/SalesReports';
import StaffManager from './components/StaffManager';

const BASE_TABS = [
  { id: 'pos', label: 'Point of Sale', icon: ShoppingCart },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'suppliers', label: 'Suppliers & Orders', icon: Truck },
  { id: 'loyalty', label: 'Customer Loyalty', icon: Award },
  { id: 'reports', label: 'Daily Reports', icon: BarChart3 },
];

function DashboardShell() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('pos');
  const [branches, setBranches] = useState([]);
  const [activeBranchId, setActiveBranchId] = useState('');

  useEffect(() => {
    if (!user) return;
    apiRequest('/branches')
      .then((res) => {
        const list = res.branches || [];
        setBranches(list);
        const preferred = user.branchId || list[0]?.id || '';
        setActiveBranchId(String(preferred));
      })
      .catch(() => {});
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 text-zinc-600 text-sm font-mono">
        Loading FreshMart V2...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const canManageStaff = user.role === 'admin' || user.role === 'manager';
  const navTabs = canManageStaff
    ? [...BASE_TABS, { id: 'staff', label: 'Staff', icon: Users }]
    : BASE_TABS;

  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col overflow-x-hidden">
      <header className="bg-slate-950 text-zinc-100 border-b border-slate-800">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2 py-0.5 bg-blue-700 text-white text-xs font-mono font-semibold rounded">
              V2
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white truncate">
                  FreshMart Operations
                </h1>
                <span className="hidden sm:inline-block text-[11px] font-mono text-zinc-400">
                  Kigali Retail
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                {user.fullName} · <span className="font-mono text-zinc-300">{user.role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-1.5 bg-slate-900 px-2.5 h-8 rounded border border-slate-700 flex-1 sm:flex-initial min-w-0">
              <Store className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <select
                aria-label="Active Branch"
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                className="bg-transparent text-xs font-medium text-zinc-100 focus:outline-none w-full truncate"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="text-zinc-900">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={logout}
              className="h-8 px-2.5 rounded bg-slate-900 hover:bg-slate-800 text-xs font-medium text-zinc-200 flex items-center gap-1.5 border border-slate-700 shrink-0 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <nav className="bg-slate-900 border-t border-slate-800">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 flex flex-nowrap overflow-x-auto">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 whitespace-nowrap shrink-0 transition ${
                    isActive
                      ? 'border-blue-500 text-white bg-slate-950/60'
                      : 'border-transparent text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-5 py-4">
        {activeTab === 'pos' && (
          <PosTerminal branches={branches} activeBranchId={activeBranchId} />
        )}
        {activeTab === 'inventory' && (
          <InventoryManager branches={branches} userRole={user.role} />
        )}
        {activeTab === 'suppliers' && (
          <SuppliersOrders
            branches={branches}
            activeBranchId={activeBranchId}
            userRole={user.role}
          />
        )}
        {activeTab === 'loyalty' && <LoyaltyCustomers />}
        {activeTab === 'reports' && <SalesReports branches={branches} />}
        {activeTab === 'staff' && canManageStaff && (
          <StaffManager branches={branches} currentUser={user} />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DashboardShell />
    </AuthProvider>
  );
}
