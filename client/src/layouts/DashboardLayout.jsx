import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [];
  if (user?.role === 'student') {
    navItems.push(
      { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/issues', label: 'Browse Issues', icon: ClipboardList },
      { to: '/issues/new', label: 'Report Issue', icon: PlusCircle },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount }
    );
  } else if (user?.role === 'technician') {
    navItems.push(
      { to: '/technician', label: 'Assigned Tasks', icon: Wrench, end: true },
      { to: '/issues', label: 'All Campus Issues', icon: ClipboardList },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount }
    );
  } else if (user?.role === 'admin') {
    navItems.push(
      { to: '/admin', label: 'Analytics Overview', icon: BarChart3, end: true },
      { to: '/admin/issues', label: 'Manage Issues', icon: ClipboardList },
      { to: '/admin/users', label: 'Manage Users', icon: Users },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount }
    );
  }

  const renderNavLinks = (onClick) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onClick}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent text-white'
                  : 'text-ink hover:bg-canvas'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4" />
              {item.label}
            </span>
            {item.badge > 0 && (
              <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-ink">
                {item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-borderline bg-surface px-4 py-3 lg:hidden">
        <Link to="/" className="text-lg font-bold tracking-tight text-ink">
          Fix<span className="text-accent">Flow</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/notifications"
            className="relative rounded-lg border border-borderline bg-canvas p-2 text-ink"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-borderline bg-canvas p-2 text-ink"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex w-72 flex-col justify-between border-r border-borderline bg-surface p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-ink">
                  Fix<span className="text-accent">Flow</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-muted hover:text-ink"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6">{renderNavLinks(() => setSidebarOpen(false))}</div>
            </div>
            <div className="border-t border-borderline pt-4">
              <p className="text-sm font-medium text-ink">{user?.name}</p>
              <p className="text-xs capitalize text-muted">{user?.role}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm font-medium text-ink hover:border-accent"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-borderline bg-surface p-5 lg:flex">
          <div>
            <Link to="/" className="block">
              <span className="text-2xl font-bold tracking-tight text-ink">
                Fix<span className="text-accent">Flow</span>
              </span>
              <p className="mt-0.5 text-xs text-muted">Smart Campus Resolution</p>
            </Link>

            <div className="mt-8">{renderNavLinks()}</div>
          </div>

          <div className="rounded-xl border border-borderline bg-canvas p-3.5">
            <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <span className="mt-2 inline-block rounded bg-surface px-2 py-0.5 text-xs font-medium capitalize text-accent">
              {user?.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-borderline bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-accent hover:text-accent"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
