import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import FormField from '../components/FormField';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (form.password.length < 8 || !/\d/.test(form.password) || !/[A-Za-z]/.test(form.password))
      e.password = 'Use at least 8 characters with a letter and a number.';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match.';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setServerError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api.post('/auth/register', { name: form.name, email: form.email, password: form.password });
      setDone(true);
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="auth-stage">
        <div className="card narrow">
          <h1>Check your email</h1>
          <p>We sent a verification link to <strong>{form.email}</strong>. Open it to activate your account, then log in.</p>
          <Link to="/login" className="btn">Go to log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-stage">
      <section className="auth-split-card">
        <div className="auth-showcase">
          <div className="auth-showcase-bg">
            <img src="/images/pizza-supreme.jpg" alt="" aria-hidden="true" />
          </div>
          <div className="auth-showcase-content">
            <span className="hero-kicker">JOIN OVENLY</span>
            <h2>Craft custom pizzas &amp; track every bake live.</h2>
            <p className="muted">
              Create your Ovenly account in seconds for saved addresses, faster checkout, and live delivery tracking.
            </p>
            <ul className="auth-highlights">
              <li><span>Custom</span> 4-step artisan pizza builder</li>
              <li><span>Express</span> Avg 30-min hot delivery</li>
              <li><span>Secure</span> Email-verified member access</li>
            </ul>
          </div>
        </div>

        <form className="auth-panel" onSubmit={submit} noValidate>
          <div className="auth-mode-tabs" role="tablist" aria-label="Account mode">
            <Link to="/login" className="auth-mode-tab">Log in</Link>
            <Link to="/register" className="auth-mode-tab active">Sign up</Link>
          </div>

          <div className="auth-panel-head">
            <h1>Create Your Account</h1>
            <p className="muted small">Join Ovenly and get hot wood-fired pizzas delivered fast.</p>
          </div>

          {serverError && <div className="alert error" role="alert">{serverError}</div>}
          <FormField label="Full Name" name="name" placeholder="Muhammad Akmal" value={form.name} onChange={change} error={errors.name} autoComplete="name" />
          <FormField label="Email address" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={change} error={errors.email} autoComplete="email" />
          <FormField label="Password" name="password" type="password" placeholder="Min 8 chars, letter + number" value={form.password} onChange={change} error={errors.password} hint="At least 8 characters, with a letter and a number." autoComplete="new-password" />
          <FormField label="Confirm password" name="confirm" type="password" placeholder="Re-enter password" value={form.confirm} onChange={change} error={errors.confirm} autoComplete="new-password" />

          <button className="btn btn-full" disabled={busy}>{busy ? 'Creating account…' : 'Create Account →'}</button>
          <p className="auth-switch-note muted small">Already registered? <Link to="/login">Log in</Link></p>
        </form>
      </section>
    </div>
  );
}
