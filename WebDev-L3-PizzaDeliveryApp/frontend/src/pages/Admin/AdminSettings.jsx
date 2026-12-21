import { useEffect, useState } from 'react';
import api, { errMsg } from '../../services/api';
import Spinner from '../../components/Spinner';

export default function AdminSettings() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/settings').then((r) => setForm(r.data.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const { data } = await api.put('/admin/settings', form);
      setForm(data.data);
      setMsg('Store & system settings saved!');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading settings" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">SYSTEM CONFIGURATION</span>
          <h1>Store &amp; Alert Settings</h1>
        </div>
      </section>

      {error && <div className="alert error">{error}</div>}
      {msg && <div className="alert success">{msg}</div>}

      <form className="card" onSubmit={save}>
        <div className="form-two-col">
          <div className="field">
            <label htmlFor="sName">Store Name</label>
            <input id="sName" type="text" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="sEmail">Support Email</label>
            <input id="sEmail" type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} required />
          </div>
        </div>

        <div className="form-two-col">
          <div className="field">
            <label htmlFor="sPhone">Support Phone</label>
            <input id="sPhone" type="text" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="sAddress">Store Address</label>
            <input id="sAddress" type="text" value={form.storeAddress} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} />
          </div>
        </div>

        <div className="form-two-col">
          <div className="field">
            <label htmlFor="sEta">Average Delivery ETA (mins)</label>
            <input id="sEta" type="number" min="10" max="120" value={form.avgDeliveryMinutes} onChange={(e) => setForm({ ...form, avgDeliveryMinutes: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label htmlFor="sThresh">Default Low-Stock Threshold</label>
            <input id="sThresh" type="number" min="1" max="500" value={form.stockThreshold} onChange={(e) => setForm({ ...form, stockThreshold: Number(e.target.value) })} />
          </div>
        </div>

        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
