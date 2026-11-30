import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronDown,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  UserCircle,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'New Interview', to: '/interview/new', icon: PlusCircle },
  { label: 'History', to: '/history', icon: History },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Profile', to: '/profile', icon: UserCircle },
];

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/interview/new': 'New Interview',
  '/history': 'Interview History',
  '/analytics': 'Performance Analytics',
  '/profile': 'Account & Profile',
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout(true);
    navigate('/login', { replace: true });
  };

  const pageTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.endsWith('/report')
      ? 'Interview Report'
      : location.pathname.startsWith('/interview/')
        ? 'Live Interview Session'
        : 'Workspace');

  const renderNavLinks = (collapsed = false) => (
    <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Primary navigation">
      {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
              collapsed && 'justify-center px-2',
              isActive
                ? 'bg-brand-600/15 text-brand-200 border border-brand-500/30 shadow-sm'
                : 'text-slate-400 border border-transparent hover:bg-surface-800/70 hover:text-slate-100'
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          {!collapsed ? <span className="truncate">{label}</span> : null}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface-950 text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-800/80 bg-surface-900/70 backdrop-blur-md transition-all duration-200',
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-slate-800/80 px-4',
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <BrandLogo to="/dashboard" compact={sidebarCollapsed} />
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-surface-800 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {renderNavLinks(sidebarCollapsed)}

        <div className="border-t border-slate-800/80 p-3">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex w-full items-center justify-center rounded-xl p-2.5 text-slate-400 transition-colors hover:bg-surface-800 hover:text-slate-100"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 flex w-72 flex-col border-r border-slate-800 bg-surface-900"
            >
              <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
                <BrandLogo to="/dashboard" />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-800 hover:text-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavLinks(false)}
              <div className="border-t border-slate-800 p-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-surface-950/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-slate-800 bg-surface-900 p-2 text-slate-300 hover:bg-surface-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-slate-100 sm:text-lg">{pageTitle}</h1>
            </div>
          </div>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-surface-900/90 px-2.5 py-1.5 text-left transition-colors hover:border-slate-700 hover:bg-surface-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-lg object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600/25 text-xs font-semibold text-brand-200">
                  {getInitials(user?.name)}
                </span>
              )}
              <div className="hidden sm:block">
                <p className="max-w-[140px] truncate text-xs font-medium text-slate-100">
                  {user?.name}
                </p>
                <p className="max-w-[140px] truncate text-[11px] text-slate-400">
                  {user?.targetRole || user?.email}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>

            <AnimatePresence>
              {userMenuOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-800 bg-surface-900 p-1.5 shadow-2xl"
                >
                  <div className="border-b border-slate-800 px-3 py-2">
                    <p className="truncate text-sm font-medium text-slate-100">{user?.name}</p>
                    <p className="truncate text-xs text-slate-400">{user?.email}</p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('/profile')}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-surface-800 hover:text-white"
                  >
                    <UserCircle className="h-4 w-4" />
                    <span>Profile & Settings</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-300 transition-colors hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
