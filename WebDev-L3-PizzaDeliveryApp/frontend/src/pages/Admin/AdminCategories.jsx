import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, rupees } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

const BAND_TINTS = ['band-ember', 'band-basil', 'band-gold', 'band-violet'];

export default function AdminCategories() {
  const [list, setList] = useState(null);
  const [pizzas, setPizzas] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', description: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        api.get('/admin/categories'),
        api.get('/pizzas'),
      ]);
      setList(cRes.data.data || []);
      setPizzas(pRes.data.data || []);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/admin/categories', form);
      setForm({ name: '', description: '' });
      setMsg('Category created.');
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const toggle = async (c) => {
    try {
      const { data } = await api.patch(`/admin/categories/${c._id}`, { isActive: !c.isActive });
      setList((prev) => prev.map((x) => (x._id === c._id ? data.data : x)));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      setList((prev) => prev.filter((x) => x._id !== id));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const pizzasFor = (catName) => {
    const q = search.trim().toLowerCase();
    return pizzas.filter((p) => {
      const sameCat = (p.category || 'Classics').toLowerCase() === catName.toLowerCase();
      if (!sameCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
  };

  const filteredCategories = useMemo(() => {
    if (!list) return [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        pizzasFor(c.name).length > 0
    );
  }, [list, pizzas, search]);

  if (!list) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading categories" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">CATEGORIES</span>
          <h1>Manage Pizza Categories &amp; Full List</h1>
        </div>
        <Link to="/admin/menu" className="btn btn-small">Open Menu Studio →</Link>
      </section>

      {error && <div className="alert error">{error}</div>}
      {msg && <div className="alert success">{msg}</div>}

      <form className="card" onSubmit={create}>
        <h2>Add Category</h2>
        <div className="form-two-col">
          <div className="field">
            <label htmlFor="catName">Name</label>
            <input id="catName" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="catDesc">Description</label>
            <input id="catDesc" type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="btn">Create Category</button>
      </form>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search categories or pizzas inside categories..."
        countLabel={`${filteredCategories.length} categories`}
      />

      <div className="table-wrap mobile-scroll-box">
        <table className="data mobile-cards">
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Pizzas Count</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCategories.map((c) => {
              const items = pizzasFor(c.name);
              return (
                <tr key={c._id}>
                  <td data-label="Category"><strong>{c.name}</strong></td>
                  <td data-label="Description" className="small muted">{c.description}</td>
                  <td data-label="Pizzas"><strong>{items.length}</strong></td>
                  <td data-label="Status"><span className="crust-badge">{c.isActive ? 'Active' : 'Hidden'}</span></td>
                  <td data-label="" className="row">
                    <button type="button" className="btn btn-small" onClick={() => toggle(c)}>
                      {c.isActive ? 'Hide' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => remove(c._id)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Complete Category-wise Pizza Directory */}
      <section className="category-bands-stack">
        {filteredCategories.map((c, idx) => {
          const items = pizzasFor(c.name);
          return (
            <div className={`category-section-band ${BAND_TINTS[idx % BAND_TINTS.length]}`} key={c._id}>
              <div className="band-header">
                <div>
                  <span className="section-kicker">{c.isActive ? 'ACTIVE CATEGORY' : 'HIDDEN CATEGORY'}</span>
                  <h2>{c.name}</h2>
                </div>
                <span className="band-count">
                  {items.length} {items.length === 1 ? 'pizza' : 'pizzas'}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="empty">No pizzas assigned to {c.name} yet.</p>
              ) : (
                <div className="table-wrap mobile-scroll-box">
                  <table className="data mobile-cards">
                    <thead>
                      <tr>
                        <th>Pizza</th>
                        <th>Ingredients</th>
                        <th>Price</th>
                        <th>Availability</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((p) => (
                        <tr key={p._id}>
                          <td data-label="Pizza">
                            <div className="row" style={{ justifyContent: 'flex-start', gap: '10px' }}>
                              <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} className="top-pizza-thumb" />
                              <strong>{p.name}</strong>
                            </div>
                          </td>
                          <td data-label="Ingredients" className="small muted">
                            {[p.base?.name, p.sauce?.name, p.cheese?.name, ...(p.vegetables || []).map((v) => v.name)]
                              .filter(Boolean)
                              .join(' · ')}
                          </td>
                          <td data-label="Price"><strong>{rupees(p.price)}</strong></td>
                          <td data-label="Availability">{p.available ? 'Available' : <span className="badge">Out of stock</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
