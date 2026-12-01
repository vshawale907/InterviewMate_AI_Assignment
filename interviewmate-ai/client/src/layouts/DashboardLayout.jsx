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
  '/interview/new': 'Interview Setup',
  '/history': 'Practice History',
  '/analytics': 'Performance Analytics',
  '/profile': 'Account & Profile',
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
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
      ? 'Session Report'
      : location.pathname.startsWith('/interview/')
        ? 'Mock Interview'
        : 'Workspace');

  const renderNavLinks = (collapsed = false) => (
    <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Primary navigation">
      {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-all duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
              collapsed && 'justify-center px-2',
              isActive
                ? 'border border-[#C66C48]/30 bg-[#F2DFD4] text-[#282722]'
                : 'border border-transparent text-[#77736B] hover:bg-[#EDE6DB]/80 hover:text-[#282722]'
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0 transition-colors',
                  isActive ? 'text-[#C66C48]' : 'text-[#99948B] group-hover:text-[#282722]'
                )}
              />
              {!collapsed ? <span className="truncate">{label}</span> : null}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      {/* Desktop & Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:shrink-0 border-r border-sand bg-ivory transition-all duration-200',
          sidebarCollapsed ? 'md:w-20' : 'md:w-64'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-sand px-5',
            sidebarCollapsed ? 'justify-center px-3' : 'justify-between'
          )}
        >
          <BrandLogo to="/dashboard" compact={sidebarCollapsed} />
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-[8px] p-1.5 text-ink-muted transition-colors hover:bg-oat hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {renderNavLinks(sidebarCollapsed)}

        {!sidebarCollapsed ? (
          <div className="mx-3 mb-3 rounded-[12px] border border-sand bg-cream/70 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Morrow Studio
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Prepare today. Show up tomorrow.
            </p>
          </div>
        ) : null}

        <div className="border-t border-sand p-3">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex w-full items-center justify-center rounded-[10px] p-2.5 text-ink-secondary transition-colors hover:bg-oat hover:text-ink"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-[#F9E3E0] hover:text-status-error"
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
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-[#282722]/45 backdrop-blur-xs"
              style={{ backgroundColor: 'rgba(40, 39, 34, 0.45)', backdropFilter: 'blur(4px)' }}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 flex w-72 flex-col border-r border-[#E5DED3] bg-[#FFFCF7]"
              style={{ backgroundColor: '#FFFCF7' }}
            >
              <div className="flex h-16 items-center justify-between border-b border-sand px-5">
                <BrandLogo to="/dashboard" />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-[8px] p-1.5 text-ink-muted hover:bg-oat hover:text-ink"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavLinks(false)}
              <div className="border-t border-sand p-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-[#F9E3E0] hover:text-status-error"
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sand bg-cream/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-[10px] border border-sand bg-ivory p-2 text-ink hover:bg-oat md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-ink sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 rounded-[11px] border border-sand bg-ivory px-2.5 py-1.5 text-left transition-colors hover:border-sand-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-[8px] object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-terracotta-soft text-xs font-semibold text-terracotta-hover">
                  {getInitials(user?.name)}
                </span>
              )}
              <div className="hidden sm:block">
                <p className="max-w-[140px] truncate text-xs font-medium text-ink">
                  {user?.name}
                </p>
                <p className="max-w-[140px] truncate text-[11px] text-ink-secondary">
                  {user?.targetRole || user?.email}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-ink-muted" />
            </button>

            <AnimatePresence>
              {userMenuOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-[14px] border border-[#E5DED3] bg-[#FFFCF7] p-1.5 shadow-modal"
                  style={{ backgroundColor: '#FFFCF7' }}
                >
                  <div className="border-b border-sand px-3 py-2">
                    <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
                    <p className="truncate text-xs text-ink-secondary">{user?.email}</p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('/profile')}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm text-ink-secondary transition-colors hover:bg-oat hover:text-ink"
                  >
                    <UserCircle className="h-4 w-4" />
                    <span>Profile & Settings</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="mt-0.5 flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm text-status-error transition-colors hover:bg-[#F9E3E0]"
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
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
