import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ShoppingBag,
  Users,
  Globe,
  Ticket,
  Settings,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';
import Logo from '../components/Logo';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'E-Books', icon: BookOpen },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/visitors', label: 'Visitors', icon: Globe },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
      isActive
        ? 'bg-brand-purple text-white shadow-soft'
        : 'text-gray-600 hover:bg-brand-purpleLight/50 hover:text-brand-navy'
    }`;

  return (
    <div className="flex min-h-screen bg-[#F7F5FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-purple-100 bg-white p-5">
        <Link to="/admin" className="px-2 pb-6 border-b border-purple-50">
          <Logo size="sm" showTagline={false} />
          <span className="mt-1.5 inline-block rounded-full bg-brand-purpleLight px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-purple">
            Admin Panel
          </span>
        </Link>

        <nav className="mt-6 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-purple-50 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-purple-50"
          >
            <ArrowLeft className="h-4 w-4" /> View Storefront
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-white p-5">
            <div className="flex items-center justify-between pb-4 border-b border-purple-50">
              <span className="font-display text-lg font-bold text-brand-navy">ColourNest Admin</span>
              <button onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-5 flex-1 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={linkClass}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <Link to="/" className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-600">
              <ArrowLeft className="h-4 w-4" /> Back to Store
            </Link>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-purple-100 bg-white px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl p-2 hover:bg-purple-50"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-brand-navy">Dashboard</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-gray-500">Signed in as</span>
            <span className="rounded-full bg-brand-purpleLight px-3 py-1 font-bold text-brand-purple">
              {user?.name}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
      <Toast />
    </div>
  );
}
