import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  PackagePlus, PackageMinus, ShoppingCart, LogOut, LayoutDashboard,
  Tags, Users, Box, ClipboardList, FileText, History, Moon, Sun, Bell,
  Menu, X, KeyRound, UserCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../api/client';
import Logo from './Logo';
import Avatar from './Avatar';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Box },
  { to: '/stock-in', label: 'Stock In', icon: PackagePlus },
  { to: '/stock-out', label: 'Stock Out', icon: PackageMinus },
  { to: '/record-sale', label: 'Record Sale', icon: ShoppingCart },
  { to: '/purchase-orders', label: 'Purchase Orders', icon: ClipboardList },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/categories-suppliers', label: 'Categories & Suppliers', icon: Tags },
];

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [lowStock, setLowStock] = useState([]);
  const ref = useRef(null);

  useEffect(() => {
    api.getLowStock().then(setLowStock).catch(() => setLowStock([]));
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
        <Bell className="h-4 w-4" />
        {lowStock.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-medium text-white">
            {lowStock.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-72 rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Low stock alerts</p>
          {lowStock.length === 0 ? (
            <p className="text-sm text-slate-400">Nothing needs attention</p>
          ) : (
            <ul className="space-y-1">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id} className="flex justify-between text-sm">
                  <span className="text-slate-700 dark:text-slate-200">{p.name}</span>
                  <span className="text-amber-600">{p.quantity} left</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function linkClass({ isActive }) {
  return `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`;
}

function SidebarContent({ user, onNavigate, onLogout, dark, toggleTheme }) {
  return (
    <>
      <div className="flex items-center justify-between px-2 mb-6">
        <h1 className="flex items-center">
          <Logo variant="wordmark" className="h-14 w-auto" />
        </h1>
        <button onClick={toggleTheme} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 md:hidden">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto" onClick={onNavigate}>
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass}>
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
        {user?.role === 'ADMIN' && (
          <>
            <NavLink to="/users" className={linkClass}>
              <Users className="h-4 w-4" />
              User Management
            </NavLink>
            <NavLink to="/activity-log" className={linkClass}>
              <History className="h-4 w-4" />
              Activity Log
            </NavLink>
          </>
        )}
        <NavLink to="/profile" className={linkClass}>
          <UserCircle className="h-4 w-4" />
          Profile
        </NavLink>
        <NavLink to="/change-password" className={linkClass}>
          <KeyRound className="h-4 w-4" />
          Change Password
        </NavLink>
      </nav>

      <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
        <div className="flex items-center gap-2 px-2">
          <NavLink to="/profile" onClick={onNavigate}>
            <Avatar name={user?.name} avatarUrl={user?.avatarUrl} />
          </NavLink>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.role === 'ADMIN' ? 'Administrator' : 'Staff'}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-56 flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 md:flex">
        <SidebarContent user={user} onLogout={handleLogout} dark={dark} toggleTheme={toggle} />
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-64 flex-col bg-white p-4 dark:bg-slate-950">
            <SidebarContent user={user} onNavigate={() => setMobileNavOpen(false)} onLogout={handleLogout} dark={dark} toggleTheme={toggle} />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950 md:justify-end md:px-6">
          <button onClick={() => setMobileNavOpen(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 md:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <button onClick={toggle} className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 md:inline-flex">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 dark:text-slate-100 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
