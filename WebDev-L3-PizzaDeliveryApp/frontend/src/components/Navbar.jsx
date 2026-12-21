import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';

const ICONS = {
  home: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5L12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></svg>,
  menu: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L3 20l9-3 9 3L12 2z" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /></svg>,
  offers: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><circle cx="7" cy="7" r="1.2" fill="currentColor" /></svg>,
  track: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="10" r="3" /><path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 0 0-8-8z" /></svg>,
  contact: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
  cart: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2.5 3h2.5l2.4 11.5a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 1-.8L21 7H6" /></svg>,
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const out = () => {
    closeMenu();
    logout();
    navigate('/login');
  };

  return (
    <header className="floating-nav-wrap">
      <div className="floating-nav">
        <Link to="/" className="brand" onClick={closeMenu}>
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

        <nav className={`nav-center ${menuOpen ? 'open' : ''}`} aria-label="Customer website navigation">
          <NavLink to="/" end onClick={closeMenu} className="nav-pill-item">{ICONS.home}<span>Home</span></NavLink>
          <NavLink to="/order" onClick={closeMenu} className="nav-pill-item">{ICONS.menu}<span>Our Menu</span></NavLink>
          <NavLink to="/offers" onClick={closeMenu} className="nav-pill-item">{ICONS.offers}<span>Offers</span></NavLink>
          <NavLink to="/track" onClick={closeMenu} className="nav-pill-item">{ICONS.track}<span>Track Order</span></NavLink>
          <NavLink to="/contact" onClick={closeMenu} className="nav-pill-item">{ICONS.contact}<span>Contact</span></NavLink>
          <NavLink to="/cart" onClick={closeMenu} className="nav-pill-item">
            {ICONS.cart}<span>Cart</span>
            {cartCount > 0 && <span className="cart-pill">{cartCount}</span>}
          </NavLink>

          <div className="nav-mobile-auth">
            {user ? (
              <button type="button" className="btn btn-full" onClick={out}>Log out</button>
            ) : (
              <>
                <NavLink to="/login" className="btn btn-ghost btn-full" onClick={closeMenu}>Log in</NavLink>
                <NavLink to="/register" className="btn btn-full" onClick={closeMenu}>Sign up</NavLink>
              </>
            )}
          </div>
        </nav>

        <div className="nav-right">
          <button
            type="button"
            className="theme-icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>

          {user ? (
            <div className="nav-user-actions">
              <Link to="/dashboard" className="nav-user-chip">Dashboard</Link>
              <button type="button" className="btn-nav-logout" onClick={out}>Log out</button>
            </div>
          ) : (
            <div className="nav-user-actions">
              <NavLink to="/login" className="btn-nav-login" onClick={closeMenu}>Log in</NavLink>
              <NavLink to="/register" className="btn-nav-signup" onClick={closeMenu}>Sign up</NavLink>
            </div>
          )}

          <button
            type="button"
            className="nav-burger"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  );
}
