import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const out = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">ACCOUNT &amp; PREFERENCES</span>
          <h1>Profile &amp; Settings</h1>
        </div>
      </section>

      <div className="checkout-grid">
        <section className="card">
          <h2>Account Information</h2>
          <div className="sandbox-details">
            <div><span>Name</span><strong>{user?.name}</strong></div>
            <div><span>Email</span><strong>{user?.email}</strong></div>
            <div><span>Role</span><strong>Customer</strong></div>
          </div>
          <button type="button" className="btn" onClick={out}>Log out</button>
        </section>

        <section className="card">
          <h2>Appearance</h2>
          <p className="muted">Switch between Midnight Flame (Dark) and Crisp Urban (Light) themes anytime.</p>
          <button type="button" className="btn btn-ghost" onClick={toggleTheme}>
            {theme === 'dark' ? '☀ Switch to Light Theme' : '☾ Switch to Dark Theme'}
          </button>
        </section>
      </div>
    </div>
  );
}
