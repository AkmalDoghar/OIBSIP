import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import FormField from '../components/FormField';

export default function ResetPassword() {
  const { token } = useParams();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (form.password.length < 8 || !/\d/.test(form.password) || !/[A-Za-z]/.test(form.password))
      e.password = 'Use at least 8 characters with a letter and a number.';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match.';
    setErrors(e);
    setServerError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token, password: form.password });
      setDone(true);
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="card narrow">
        <h1>Password updated</h1>
        <p>You can now log in with your new password.</p>
        <Link to="/login" className="btn">Log in</Link>
      </div>
    );

  return (
    <form className="card narrow" onSubmit={submit} noValidate>
      <h1>Choose a new password</h1>
      {serverError && <div className="alert error" role="alert">{serverError}</div>}
      <FormField label="New password" name="password" type="password" value={form.password} onChange={change} error={errors.password} autoComplete="new-password" />
      <FormField label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={change} error={errors.confirm} autoComplete="new-password" />
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
    </form>
  );
}
