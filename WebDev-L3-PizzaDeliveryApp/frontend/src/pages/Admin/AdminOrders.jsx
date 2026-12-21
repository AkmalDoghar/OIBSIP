import { useEffect, useMemo, useState } from 'react';
import api, { errMsg, rupees } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');

  const load = () =>
    api.get('/orders/admin/all').then((r) => setOrders(r.data.data)).catch((e) => setError(errMsg(e)));

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const change = async (id, status) => {
    setSavingId(id);
    setError('');
    try {
      const { data } = await api.patch(`/orders/${id}/status`, { status });
      setOrders((list) => list.map((o) => (o._id === id ? data.data : o)));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSavingId('');
    }
  };

  const describeItems = (o) => {
    if (Array.isArray(o.cartItems) && o.cartItems.length > 0) {
      return o.cartItems.map((c) => `${c.quantity}× ${c.name}`).join(', ');
    }
    return [o.items.base.name, o.items.sauce.name, o.items.cheese.name, ...o.items.vegetables.map((v) => v.name)].join(', ');
  };

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const itemsText = describeItems(o).toLowerCase();
      const matchQ =
        !q ||
        o._id.toLowerCase().includes(q) ||
        (o.user?.name || '').toLowerCase().includes(q) ||
        (o.user?.email || '').toLowerCase().includes(q) ||
        itemsText.includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, search, statusFilter]);

  if (!orders) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading orders" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">ORDER MANAGEMENT</span>
          <h1>Customer Orders ({orders.length})</h1>
        </div>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by Order #ID, customer, email, or pizza..."
        countLabel={`${filteredOrders.length} showing`}
      >
        {['All', ...STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
            onClick={() => setStatusFilter(s)}
          >
            {s}
          </button>
        ))}
      </SearchToolbar>

      {error && <div className="alert error" role="alert">{error}</div>}
      {filteredOrders.length === 0 ? (
        <p className="empty">No matching orders found.</p>
      ) : (
        <div className="table-wrap mobile-scroll-box">
          <table className="data mobile-cards">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Placed</th><th>Status</th></tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => (
                <tr key={o._id}>
                  <td data-label="Order"><strong>#{o._id.slice(-6)}</strong></td>
                  <td data-label="Customer">
                    <div>{o.user?.name || 'Customer'}<div className="muted small">{o.user?.email}</div></div>
                  </td>
                  <td data-label="Items" className="small">{describeItems(o)}</td>
                  <td data-label="Total"><strong>{rupees(o.totalPrice)}</strong></td>
                  <td data-label="Placed" className="small">{new Date(o.createdAt).toLocaleString()}</td>
                  <td data-label="Status">
                    <select
                      value={o.status}
                      disabled={savingId === o._id}
                      aria-label={`Status for order ${o._id.slice(-6)}`}
                      onChange={(e) => change(o._id, e.target.value)}
                    >
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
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
