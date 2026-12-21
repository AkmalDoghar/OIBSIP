import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { NavIcons } from './Icons';

const ADMIN_SIDEBAR_KEY = 'ovenly_admin_sidebar_collapsed_v1';

const ADMIN_GROUPS = [
  {
    title: 'MAIN MENU',
    tint: 'group-ember',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: NavIcons.dashboard },
      { to: '/admin/orders', label: 'Orders', icon: NavIcons.orders },
      { to: '/admin/inventory', label: 'Inventory', icon: NavIcons.inventory },
      { to: '/admin/menu', label: 'Menu Management', icon: NavIcons.menu },
    ],
  },
  {
    title: 'BUSINESS',
    tint: 'group-gold',
    items: [
      { to: '/admin/categories', label: 'Categories', icon: NavIcons.categories },
      { to: '/admin/customers', label: 'Customers', icon: NavIcons.customers },
      { to: '/admin/delivery', label: 'Delivery', icon: NavIcons.delivery },
      { to: '/admin/coupons', label: 'Offers & Coupons', icon: NavIcons.offers },
    ],
  },
  {
    title: 'SYSTEM',
    tint: 'group-basil',
    items: [
      { to: '/admin/analytics', label: 'Analytics', icon: NavIcons.analytics },
      { to: '/admin/reviews', label: 'Reviews & Inbox', icon: NavIcons.reviews },
      { to: '/admin/settings', label: 'Settings', icon: NavIcons.settings },
    ],
  },
];

export default function AdminShell({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(ADMIN_SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {}
  }, [collapsed]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className={`workspace-layout admin-mode ${collapsed ? 'is-collapsed' : ''}`}>
      <aside className={`workspace-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <Link to="/admin/dashboard" className="brand" onClick={() => setSidebarOpen(false)}>
            <span className="brand-emblem admin" aria-hidden="true">⚡</span>
            <span className="brand-wordmark">
              OVENLY
              <small>ADMIN CONSOLE</small>
            </span>
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? NavIcons.chevronRight : NavIcons.chevronLeft}
          </button>

          <button type="button" className="sidebar-close-btn" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">✕</button>
        </div>

        <nav className="sidebar-nav grouped" aria-label="Admin navigation">
          {ADMIN_GROUPS.map((group) => (
            <div className={`sidebar-group-card ${group.tint}`} key={group.title}>
              <span className="nav-group-title">{group.title}</span>
              <div className="group-links">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className="sidebar-link"
                    title={collapsed ? item.label : undefined}
                    data-tooltip={item.label}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <span className="sidebar-ico">{item.icon}</span>
                    <span className="sidebar-label">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

      <div className="workspace-main">
        <header className="workspace-topbar">
          <button
            type="button"
            className="nav-burger"
            aria-label="Open admin menu"
            onClick={() => setSidebarOpen(true)}
          >
            <span /><span /><span />
          </button>

          <div className="admin-top-title">
            <span className="crust-badge">ADMINISTRATION</span>
            <strong>{user?.name || 'Pizza Admin'}</strong>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="theme-icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>
            <Link to="/" className="btn-nav-login">Storefront</Link>
            <button type="button" className="btn-nav-logout" onClick={handleLogout}>Log out</button>
          </div>
        </header>

        <main className="workspace-content page-stage">
          {children}
        </main>
      </div>
    </div>
  );
}
