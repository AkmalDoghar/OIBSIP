import { useEffect, useMemo, useState } from 'react';
import api, { errMsg, rupees } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ code: '', title: '', description: '', discountPercent: 15, minOrder: 200, maxDiscount: 200 });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () =>
    api.get('/admin/coupons').then((r) => setCoupons(r.data.data)).catch((e) => setError(errMsg(e)));

  useEffect(() => { load(); }, []);

  const filteredCoupons = useMemo(() => {
    if (!coupons) return [];
    const q = search.trim().toLowerCase();
    return coupons.filter((c) => {
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
      );
    });
  }, [coupons, search]);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/admin/coupons', form);
      setMsg(`Coupon ${form.code.toUpperCase()} created!`);
      setForm({ code: '', title: '', description: '', discountPercent: 15, minOrder: 200, maxDiscount: 200 });
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const toggle = async (id) => {
    try {
      const { data } = await api.patch(`/admin/coupons/${id}/toggle`);
      setCoupons((prev) => prev.map((c) => (c._id === id ? data.data : c)));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/admin/coupons/${id}`);
      setCoupons((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  if (!coupons) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading offers & coupons" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">PROMOTIONS</span>
          <h1>Offers &amp; Coupons</h1>
        </div>
      </section>

      {error && <div className="alert error">{error}</div>}
      {msg && <div className="alert success">{msg}</div>}

      <form className="card" onSubmit={create}>
        <h2>Create Promo Code</h2>
        <div className="form-two-col">
          <div className="field">
            <label htmlFor="cCode">Code</label>
            <input id="cCode" type="text" placeholder="PIZZA25" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
          </div>
          <div className="field">
            <label htmlFor="cTitle">Offer Title</label>
            <input id="cTitle" type="text" placeholder="25% Weekend Special" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
        </div>

        <div className="form-two-col">
          <div className="field">
            <label htmlFor="cPct">Discount (%)</label>
            <input id="cPct" type="number" min="1" max="90" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} required />
          </div>
          <div className="field">
            <label htmlFor="cMin">Min Order (₹)</label>
            <input id="cMin" type="number" min="0" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
          </div>
        </div>

        <div className="form-two-col">
          <div className="field">
            <label htmlFor="cMax">Max Discount Cap (₹)</label>
            <input id="cMax" type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label htmlFor="cDesc">Description</label>
            <input id="cDesc" type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="btn">Publish Coupon</button>
      </form>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search coupons by code, title, or description..."
        countLabel={`${filteredCoupons.length} coupons`}
      />

      <div className="table-wrap mobile-scroll-box">
        <table className="data mobile-cards">
          <thead>
            <tr><th>Code</th><th>Title</th><th>Discount</th><th>Min Order</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filteredCoupons.map((c) => (
              <tr key={c._id}>
                <td data-label="Code"><code>{c.code}</code></td>
                <td data-label="Title">{c.title}</td>
                <td data-label="Discount">{c.discountPercent}% (max {rupees(c.maxDiscount)})</td>
                <td data-label="Min Order">{rupees(c.minOrder)}</td>
                <td data-label="Status"><span className="crust-badge">{c.isActive ? 'Active' : 'Paused'}</span></td>
                <td data-label="" className="row">
                  <button type="button" className="btn btn-small" onClick={() => toggle(c._id)}>{c.isActive ? 'Pause' : 'Enable'}</button>
                  <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => remove(c._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
