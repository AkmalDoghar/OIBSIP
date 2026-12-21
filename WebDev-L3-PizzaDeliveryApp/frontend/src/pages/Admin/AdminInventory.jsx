import { useEffect, useMemo, useState } from 'react';
import api, { errMsg } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

const GROUPS = [
  ['base', 'Pizza bases'],
  ['sauce', 'Sauces'],
  ['cheese', 'Cheeses'],
  ['vegetable', 'Vegetables'],
];

function Row({ item, onSaved, onError }) {
  const [vals, setVals] = useState({ quantity: item.quantity, threshold: item.threshold, price: item.price });
  const [busy, setBusy] = useState(false);
  const low = item.quantity < item.threshold;
  const dirty = ['quantity', 'threshold', 'price'].some((k) => Number(vals[k]) !== item[k]);

  useEffect(() => {
    setVals({ quantity: item.quantity, threshold: item.threshold, price: item.price });
  }, [item.quantity, item.threshold, item.price]);

  const set = (k) => (e) => setVals({ ...vals, [k]: e.target.value });

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/inventory/${item._id}`, {
        quantity: Number(vals.quantity),
        threshold: Number(vals.threshold),
        price: Number(vals.price),
      });
      onSaved(data.data);
    } catch (err) {
      onError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className={low ? 'low' : ''}>
      <td data-label="Ingredient">
        <strong>{item.name}</strong> {low && <span className="badge">Low stock</span>}
      </td>
      <td data-label="In stock"><input type="number" min="0" aria-label={`${item.name} quantity`} value={vals.quantity} onChange={set('quantity')} /></td>
      <td data-label="Alert below"><input type="number" min="0" aria-label={`${item.name} threshold`} value={vals.threshold} onChange={set('threshold')} /></td>
      <td data-label="Price (₹)"><input type="number" min="0" aria-label={`${item.name} price`} value={vals.price} onChange={set('price')} /></td>
      <td data-label=""><button className="btn btn-small" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></td>
    </tr>
  );
}

export default function AdminInventory() {
  const [items, setItems] = useState(null);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [checking, setChecking] = useState(false);

  const load = () =>
    api.get('/inventory').then((r) => setItems(r.data.data)).catch((e) => setError(errMsg(e)));

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // stock drops as orders come in
    return () => clearInterval(t);
  }, []);

  const saved = (updated) => {
    setError('');
    setNotice(`${updated.name} updated.`);
    setItems((list) => list.map((i) => (i._id === updated._id ? updated : i)));
  };

  const runCheck = async () => {
    setChecking(true);
    setError('');
    try {
      const { data } = await api.post('/inventory/check-alerts');
      setNotice(data.message);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setChecking(false);
    }
  };

  const filteredItems = useMemo(() => {
    if (!items) return [];
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      const isLow = i.quantity < i.threshold;
      const matchLow = !lowOnly || isLow;
      const matchQ = !q || i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
      return matchLow && matchQ;
    });
  }, [items, search, lowOnly]);

  if (!items) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading inventory" />;
  const lowCount = items.filter((i) => i.quantity < i.threshold).length;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">PANTRY STOCK</span>
          <h1>Inventory</h1>
        </div>
        <button className="btn btn-ghost" onClick={runCheck} disabled={checking}>
          {checking ? 'Checking…' : 'Send low-stock email now'}
        </button>
      </section>
      <p className="muted">
        {lowCount ? `${lowCount} item(s) are below their threshold.` : 'All items are above their threshold.'} An email goes to the admin every hour while items stay low.
      </p>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search ingredient by name or group (e.g. Mozzarella, Paneer)..."
        countLabel={`${filteredItems.length} items`}
      >
        <button
          type="button"
          className={`filter-chip ${!lowOnly ? 'active' : ''}`}
          onClick={() => setLowOnly(false)}
        >
          All Stock
        </button>
        <button
          type="button"
          className={`filter-chip ${lowOnly ? 'active' : ''}`}
          onClick={() => setLowOnly(true)}
        >
          Low Stock Only ({lowCount})
        </button>
      </SearchToolbar>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      {GROUPS.map(([cat, title]) => {
        const groupRows = filteredItems.filter((i) => i.category === cat);
        if (groupRows.length === 0 && (search || lowOnly)) return null;
        return (
          <section key={cat} className="page-stack" style={{ gap: '0.7rem' }}>
            <div className="band-header">
              <h2>{title}</h2>
              <span className="band-count">{groupRows.length} items</span>
            </div>
            <div className="table-wrap mobile-scroll-box">
              <table className="data mobile-cards">
                <thead>
                  <tr><th>Item</th><th>In stock</th><th>Alert below</th><th>Price (₹)</th><th></th></tr>
                </thead>
                <tbody>
                  {groupRows.map((i) => (
                    <Row key={i._id} item={i} onSaved={saved} onError={setError} />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
