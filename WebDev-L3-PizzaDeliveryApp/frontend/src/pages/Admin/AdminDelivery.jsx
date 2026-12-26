import { useEffect, useMemo, useState } from 'react';
import api, { errMsg } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

const RIDERS = ['Unassigned', 'Ali Raza (Rider #01)', 'Hamza Khan (Rider #02)', 'Zain Malik (Rider #03)'];

export default function AdminDelivery() {
  const [orders, setOrders] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    api.get('/orders/admin/all').then((r) => setOrders(r.data.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const updateDelivery = async (id, patch) => {
    setSavingId(id);
    setError('');
    try {
      const { data } = await api.patch(`/orders/${id}/status`, patch);
      setOrders((list) => list.map((o) => (o._id === id ? data.data : o)));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSavingId('');
    }
  };

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (!q) return true;
      return (
        o._id.toLowerCase().includes(q) ||
        (o.user?.name || '').toLowerCase().includes(q) ||
        (o.deliveryAddress?.street || '').toLowerCase().includes(q) ||
        (o.deliveryAddress?.city || '').toLowerCase().includes(q) ||
        (o.deliveryAddress?.phone || '').toLowerCase().includes(q) ||
        (o.deliveryDriver || '').toLowerCase().includes(q)
      );
    });
  }, [orders, search]);

  if (!orders) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading deliveries" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">DISPATCH &amp; LOGISTICS</span>
          <h1>Delivery Management</h1>
        </div>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by Order #ID, customer, city, phone or rider..."
        countLabel={`${filteredOrders.length} deliveries`}
      />

      {error && <div className="alert error">{error}</div>}
      {filteredOrders.length === 0 ? (
        <p className="empty">No matching deliveries found.</p>
      ) : (
        <div className="table-wrap mobile-scroll-box">
          <table className="data mobile-cards">
            <thead>
              <tr><th>Order</th><th>Destination</th><th>Assigned Rider</th><th>ETA (mins)</th><th>Status</th></tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => (
                <tr key={o._id}>
                  <td data-label="Order">
                    <div><strong>#{o._id.slice(-6)}</strong><div className="muted small">{o.user?.name}</div></div>
                  </td>
                  <td data-label="Destination" className="small">
                    <div>
                      {o.deliveryAddress?.street ? `${o.deliveryAddress.street}, ${o.deliveryAddress.city}` : 'Counter / Local Pickup'}
                      {o.deliveryAddress?.phone && <div className="muted">{o.deliveryAddress.phone}</div>}
                    </div>
                  </td>
                  <td data-label="Assigned Rider">
                    <select
                      value={o.deliveryDriver || 'Unassigned'}
                      disabled={savingId === o._id}
                      onChange={(e) => updateDelivery(o._id, { deliveryDriver: e.target.value })}
                    >
                      {RIDERS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td data-label="ETA (mins)">
                    <input
                      type="number"
                      min="5"
                      max="120"
                      defaultValue={o.estimatedMinutes || 30}
                      onBlur={(e) => {
                        const nextVal = Number(e.target.value);
                        if (!Number.isFinite(nextVal) || nextVal === (o.estimatedMinutes || 30)) return;
                        updateDelivery(o._id, { estimatedMinutes: nextVal });
                      }}
                    />
                  </td>
                  <td data-label="Status">
                    <select
                      value={o.status}
                      disabled={savingId === o._id}
                      onChange={(e) => updateDelivery(o._id, { status: e.target.value })}
                    >
                      <option>Order Received</option>
                      <option>In Kitchen</option>
                      <option>Sent to Delivery</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
