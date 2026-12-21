import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import FormField from '../../components/FormField';

export default function AdminLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (!form.password) e.password = 'Enter your password.';
    setErrors(e);
    setServerError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const { data } = await api.post('/admin/login', form);
      login(data.data.token, data.data.user);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-stage">
      <section className="auth-split-card">
        <div className="auth-showcase">
          <div className="auth-showcase-bg">
            <img src="/images/pizza-fire-garden.jpg" alt="" aria-hidden="true" />
          </div>
          <div className="auth-showcase-content">
            <span className="hero-kicker">EXECUTIVE CONSOLE</span>
            <h2>Ovenly Kitchen &amp; Store Control Center.</h2>
            <p className="muted">
              Manage live customer orders, monitor MongoDB revenue analytics, and restock fresh kitchen inventory.
            </p>
            <ul className="auth-highlights">
              <li><span>Real-Time</span> Live revenue &amp; order charts</li>
              <li><span>Inventory</span> Low-stock pantry watchdog</li>
              <li><span>RBAC</span> Protected admin JWT access</li>
            </ul>
          </div>
        </div>

        <form className="auth-panel" onSubmit={submit} noValidate>
          <span className="promo-badge-pill">ADMIN PORTAL</span>
          <div className="auth-panel-head">
            <h1>Admin Sign In</h1>
            <p className="muted small">Sign in with your administrator credentials.</p>
          </div>

          {serverError && <div className="alert error" role="alert">{serverError}</div>}
          <FormField label="Admin email" name="email" type="email" placeholder="admin@ovenly.test" value={form.email} onChange={change} error={errors.email} autoComplete="username" />
          <FormField label="Password" name="password" type="password" placeholder="Enter admin password" value={form.password} onChange={change} error={errors.password} autoComplete="current-password" />

          <button className="btn btn-full" disabled={busy}>{busy ? 'Authenticating…' : 'Open Admin Console →'}</button>
          <p className="auth-switch-note muted small">
            Customer account? <Link to="/login">Go to Customer Login</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
