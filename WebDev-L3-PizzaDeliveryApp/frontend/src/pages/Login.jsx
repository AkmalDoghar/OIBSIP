import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/FormField';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
      const { data } = await api.post('/auth/login', form);
      login(data.data.token, data.data.user);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-stage">
      <section className="auth-split-card">
        {/* Left Visual Bistro Panel */}
        <div className="auth-showcase">
          <div className="auth-showcase-bg">
            <img src="/images/hero-pizza.jpg" alt="" aria-hidden="true" />
          </div>
          <div className="auth-showcase-content">
            <span className="hero-kicker">OVENLY ARTISAN BISTRO</span>
            <h2>Fresh from our stone oven to your table.</h2>
            <p className="muted">
              Sign in to track live kitchen prep, reorder your signature pies, and unlock member-only coupons.
            </p>
            <ul className="auth-highlights">
              <li><span>485°C</span> Stone-baked sourdough craft</li>
              <li><span>Live</span> Real-time oven &amp; rider radar</li>
              <li><span>20% OFF</span> First order with <code>WELCOME20</code></li>
            </ul>
          </div>
        </div>

        {/* Right Login Form Panel */}
        <form className="auth-panel" onSubmit={submit} noValidate>
          <div className="auth-mode-tabs" role="tablist" aria-label="Account mode">
            <Link to="/login" className="auth-mode-tab active">Log in</Link>
            <Link to="/register" className="auth-mode-tab">Sign up</Link>
          </div>

          <div className="auth-panel-head">
            <h1>Welcome Back</h1>
            <p className="muted small">Enter your email and password to continue ordering.</p>
          </div>

          {serverError && <div className="alert error" role="alert">{serverError}</div>}

          <FormField
            label="Email address"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={change}
            error={errors.email}
            autoComplete="email"
          />

          <FormField
            label="Password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={form.password}
            onChange={change}
            error={errors.password}
            autoComplete="current-password"
          />

          <div className="auth-aux-row">
            <span className="muted small">Protected with JWT &amp; bcrypt</span>
            <Link to="/forgot-password" className="auth-forgot-link">Forgot password?</Link>
          </div>

          <button className="btn btn-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Log in to Ovenly →'}
          </button>

          <p className="auth-switch-note muted small">
            New to Ovenly? <Link to="/register">Create a free account</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
