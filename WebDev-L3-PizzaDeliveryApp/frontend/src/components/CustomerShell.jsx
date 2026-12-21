import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { NavIcons } from './Icons';

const SIDEBAR_KEY = 'ovenly_sidebar_collapsed_v1';

export default function CustomerShell({ children }) {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {}
  }, [collapsed]);

  const groups = [
    {
      title: 'DISCOVER',
      tint: 'group-ember',
      items: [
        { to: '/', label: 'Dashboard', icon: NavIcons.dashboard, end: true },
        { to: '/order', label: 'Our Menu', icon: NavIcons.menu },
        { to: '/build', label: 'Build Pizza', icon: NavIcons.build },
      ],
    },
    {
      title: 'ORDERS & DEALS',
      tint: 'group-gold',
      items: [
        ...(user ? [{ to: '/my-orders', label: 'My Orders', icon: NavIcons.orders }] : []),
        { to: '/offers', label: 'Offers', icon: NavIcons.offers },
        { to: '/track', label: 'Track Order', icon: NavIcons.track },
        { to: '/cart', label: 'Cart', icon: NavIcons.cart, showBadge: true },
      ],
    },
    {
      title: user ? 'ACCOUNT & HELP' : 'SUPPORT',
      tint: 'group-basil',
      items: [
        { to: '/contact', label: 'Contact Us', icon: NavIcons.contact },
        ...(user ? [{ to: '/profile', label: 'Profile', icon: NavIcons.profile }] : []),
      ],
    },
  ];

  const handleSearchChange = (val) => {
    setSearch(val);
    if (val.trim().toLowerCase() === 'admin') {
      navigate('/admin/login');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim();
    if (q.toLowerCase() === 'admin') {
      navigate('/admin/login');
      return;
    }
    navigate(q ? `/order?q=${encodeURIComponent(q)}` : '/order');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className={`workspace-layout ${collapsed ? 'is-collapsed' : ''}`}>
      {/* Left Collapsible Sidebar */}
      <aside className={`workspace-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <Link to="/" className="brand" onClick={() => setSidebarOpen(false)}>
            <span className="brand-emblem" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 2.5C12 2.5 19 8.5 19 14.5C19 18.64 15.87 22 12 22C8.13 22 5 18.64 5 14.5C5 11.4 6.95 8.2 8.7 6.3C8.7 6.3 8.9 9.1 10.6 10C10.6 7.4 12 2.5 12 2.5Z" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-wordmark">
              OVENLY
              <small>PIZZA DELIVERY</small>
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

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <nav className="sidebar-nav grouped" aria-label="Customer navigation">
          {groups.map((group) => (
            <div className={`sidebar-group-card ${group.tint}`} key={group.title}>
              <span className="nav-group-title">{group.title}</span>
              <div className="group-links">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={Boolean(item.end)}
                    className="sidebar-link"
                    title={collapsed ? item.label : undefined}
                    data-tooltip={item.label}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <span className="sidebar-ico">{item.icon}</span>
                    <span className="sidebar-label">{item.label}</span>
                    {item.showBadge && cartCount > 0 && <span className="cart-pill">{cartCount}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-promo-box">
          <span className="promo-crown" aria-hidden="true">👑</span>
          <strong>Premium Taste, Better Together!</strong>
          <p className="muted small">Use code <code>WELCOME20</code> for 20% off your order.</p>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

      {/* Right Main Area */}
      <div className="workspace-main">
        <header className="workspace-topbar">
          <button
            type="button"
            className="nav-burger"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            <span /><span /><span />
          </button>

          <form className="topbar-search" onSubmit={handleSearchSubmit}>
            <span className="search-ico" aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search for pizzas, sauces..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label="Search pizzas"
            />
          </form>

          <div className="topbar-right">
            <button
              type="button"
              className="theme-icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>

            <Link to="/cart" className="topbar-cart-btn" aria-label="Cart">
              {NavIcons.cart}
              {cartCount > 0 && <span className="cart-pill">{cartCount}</span>}
            </Link>

            {user ? (
              <>
                <Link to="/profile" className="topbar-user-pill">
                  <span className="user-avatar-sm">{initials}</span>
                  <span className="user-name-txt">{user.name}</span>
                </Link>
                <button type="button" className="btn-nav-logout" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <div className="topbar-guest-actions">
                <NavLink to="/login" className="btn-nav-login">Log in</NavLink>
                <NavLink to="/register" className="btn-nav-signup">Sign up</NavLink>
              </div>
            )}
          </div>
        </header>

        <main className="workspace-content page-stage">
          {children}
        </main>
      </div>
    </div>
  );
}
