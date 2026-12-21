import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import OrderTracker from '../components/OrderTracker';
import Spinner from '../components/Spinner';

export default function TrackOrder() {
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('id') || '');
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const lookup = async (targetCode) => {
    const clean = String(targetCode || '').trim();
    if (clean.length < 6) {
      setError('Enter at least the last 6 characters of your Order ID (e.g. a1b2c3).');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { data } = await api.get(`/orders/track/${encodeURIComponent(clean)}`);
      setOrder(data.data);
    } catch (err) {
      setOrder(null);
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const initial = params.get('id');
    if (initial) lookup(initial);
  }, [params]);

  const submit = (e) => {
    e.preventDefault();
    lookup(code);
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">LIVE DELIVERY TRACKER</span>
          <h1>Track Your Pizza Order</h1>
          <p className="muted">Enter your Order ID (or the last 6 characters shown on your receipt) to view live kitchen &amp; delivery updates.</p>
        </div>
      </section>

      <form className="card track-form" onSubmit={submit}>
        <input
          type="text"
          placeholder="Enter Order ID (e.g. 9f3c1a)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Checking…' : 'Track Live →'}
        </button>
      </form>

      {error && <div className="alert error" role="alert">{error}</div>}
      {busy && <Spinner label="Locating your order" />}

      {order && !busy && (
        <article className="card track-result-card">
          <div className="row">
            <div>
              <span className="crust-badge">CONFIRMED ORDER</span>
              <h2>Order #{order.shortId}</h2>
              <p className="muted small">{order.summary}</p>
            </div>
            <strong className="price">{rupees(order.totalPrice)}</strong>
          </div>

          <OrderTracker status={order.status} />

          <div className="track-meta-grid">
            <div>
              <span className="muted small">Assigned Rider</span>
              <strong>{order.deliveryDriver || 'Assigning rider...'}</strong>
            </div>
            <div>
              <span className="muted small">Estimated Arrival</span>
              <strong>~{order.estimatedMinutes || 30} mins</strong>
            </div>
            <div>
              <span className="muted small">Destination City</span>
              <strong>{order.city || 'Standard Zone'}</strong>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
