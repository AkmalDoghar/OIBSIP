import { useEffect, useMemo, useState } from 'react';
import api, { errMsg, rupees } from '../../services/api';
import SearchToolbar from '../../components/SearchToolbar';
import Spinner from '../../components/Spinner';

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const PAY_FILTERS = ['All', 'Paid', 'Pending', 'Failed'];

const payBadgeClass = (paymentStatus) => {
  if (paymentStatus === 'Paid') return 'crust-badge status-resolved';
  if (paymentStatus === 'Failed') return 'crust-badge status-unread';
  return 'crust-badge status-replied';
};

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [viewTab, setViewTab] = useState('active');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [payFilter, setPayFilter] = useState('All');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [savingId, setSavingId] = useState('');

  const load = () =>
    api
      .get('/orders/admin/all', { params: { includeAll: 1 } })
      .then((r) => setOrders(r.data.data))
      .catch((e) => setError(errMsg(e)));

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const change = async (id, status) => {
    setSavingId(id);
    setError('');
    setMsg('');
    try {
      const { data } = await api.patch(`/orders/${id}/status`, { status });
      setOrders((list) => list.map((o) => (o._id === id ? data.data : o)));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSavingId('');
    }
  };

  const moveToHistory = async (order) => {
    setSavingId(order._id);
    setError('');
    setMsg('');
    try {
      const { data } = await api.patch(`/orders/${order._id}/archive`);
      setOrders((list) => list.map((o) => (o._id === order._id ? data.data : o)));
      setMsg(`Order #${order._id.slice(-6)} saved to Order History.`);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSavingId('');
    }
  };

  const restoreFromHistory = async (order) => {
    setSavingId(order._id);
    setError('');
    setMsg('');
    try {
      const { data } = await api.patch(`/orders/${order._id}/restore`);
      setOrders((list) => list.map((o) => (o._id === order._id ? data.data : o)));
      setMsg(`Order #${order._id.slice(-6)} restored to Active Orders.`);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSavingId('');
    }
  };

  const deletePermanently = async (order) => {
    setSavingId(order._id);
    setError('');
    setMsg('');
    try {
      await api.delete(`/orders/${order._id}`);
      setOrders((list) => list.filter((o) => o._id !== order._id));
      setMsg(`Order #${order._id.slice(-6)} permanently removed.`);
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

  const activeOrders = useMemo(
    () => (orders ? orders.filter((o) => !o.adminArchived) : []),
    [orders]
  );
  const historyOrders = useMemo(
    () => (orders ? orders.filter((o) => Boolean(o.adminArchived)) : []),
    [orders]
  );

  const counts = useMemo(() => {
    const list = viewTab === 'history' ? historyOrders : activeOrders;
    return {
      Paid: list.filter((o) => o.paymentStatus === 'Paid').length,
      Pending: list.filter((o) => o.paymentStatus === 'Pending').length,
      Failed: list.filter((o) => o.paymentStatus === 'Failed').length,
    };
  }, [viewTab, activeOrders, historyOrders]);

  const filteredOrders = useMemo(() => {
    const base = viewTab === 'history' ? historyOrders : activeOrders;
    const q = search.trim().toLowerCase();
    return base.filter((o) => {
      const matchPay = payFilter === 'All' || o.paymentStatus === payFilter;
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const itemsText = describeItems(o).toLowerCase();
      const matchQ =
        !q ||
        o._id.toLowerCase().includes(q) ||
        (o.user?.name || '').toLowerCase().includes(q) ||
        (o.user?.email || '').toLowerCase().includes(q) ||
        (o.razorpayPaymentId || '').toLowerCase().includes(q) ||
        itemsText.includes(q);
      return matchPay && matchStatus && matchQ;
    });
  }, [viewTab, activeOrders, historyOrders, payFilter, statusFilter, search]);

  if (!orders) return error ? <div className="alert error">{error}</div> : <Spinner label="Loading orders" />;

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">ORDER &amp; PAYMENT MONITOR</span>
          <h1>
            {viewTab === 'history'
              ? `Order History (${historyOrders.length})`
              : `Customer Orders (${activeOrders.length})`}
          </h1>
          <p className="muted small">
            Live payment verification ({counts.Paid} Paid &bull; {counts.Pending} Pending &bull; {counts.Failed} Failed). Archive completed orders cleanly to History.
          </p>
        </div>

        <div className="bento-filter-tabs" role="tablist" aria-label="Order queue view">
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === 'active'}
            className={`bento-tab ${viewTab === 'active' ? 'active' : ''}`}
            onClick={() => setViewTab('active')}
          >
            Active Queue ({activeOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === 'history'}
            className={`bento-tab ${viewTab === 'history' ? 'active' : ''}`}
            onClick={() => setViewTab('history')}
          >
            Order History ({historyOrders.length})
          </button>
        </div>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by Order #ID, Payment ID, customer, email, or pizza..."
        countLabel={`${filteredOrders.length} showing`}
      >
        {PAY_FILTERS.map((pf) => (
          <button
            key={pf}
            type="button"
            className={`filter-chip ${payFilter === pf ? 'active' : ''}`}
            onClick={() => setPayFilter(pf)}
          >
            {pf === 'All' ? 'All Payments' : `${pf} (${counts[pf] ?? 0})`}
          </button>
        ))}
        {['All', ...STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
            onClick={() => setStatusFilter(s)}
          >
            {s === 'All' ? 'All Statuses' : s}
          </button>
        ))}
      </SearchToolbar>

      {error && <div className="alert error" role="alert">{error}</div>}
      {msg && <div className="alert success" role="status">{msg}</div>}

      {filteredOrders.length === 0 ? (
        <p className="empty">
          {viewTab === 'history'
            ? 'No archived orders in history yet.'
            : 'No matching orders in the active queue.'}
        </p>
      ) : (
        <div className="table-wrap mobile-scroll-box">
          <table className="data mobile-cards">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Payment</th>
                <th>Total</th>
                <th>{viewTab === 'history' ? 'Archived' : 'Placed'}</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => {
                const isPaid = o.paymentStatus === 'Paid';
                const canArchive = !isPaid || o.status === 'Sent to Delivery';

                return (
                  <tr key={o._id}>
                    <td data-label="Order"><strong>#{o._id.slice(-6)}</strong></td>
                    <td data-label="Customer">
                      <div>
                        {o.user?.name || 'Customer'}
                        <div className="muted small">{o.user?.email}</div>
                      </div>
                    </td>
                    <td data-label="Items" className="small">{describeItems(o)}</td>
                    <td data-label="Payment">
                      <div className="pay-cell-stack">
                        <span className={payBadgeClass(o.paymentStatus)}>
                          {o.paymentStatus === 'Paid' ? 'Paid ✓' : o.paymentStatus === 'Failed' ? 'Failed ✕' : 'Pending ⏳'}
                        </span>
                        <span className="muted small">
                          {o.paymentMethod === 'razorpay' ? 'Razorpay' : 'Test Mode'}
                          {o.razorpayPaymentId ? ` · ${o.razorpayPaymentId.slice(-8)}` : ''}
                        </span>
                      </div>
                    </td>
                    <td data-label="Total"><strong>{rupees(o.totalPrice)}</strong></td>
                    <td data-label={viewTab === 'history' ? 'Archived' : 'Placed'} className="small">
                      {new Date(viewTab === 'history' && o.archivedAt ? o.archivedAt : o.createdAt).toLocaleString()}
                    </td>
                    <td data-label="Status">
                      {viewTab === 'history' || !isPaid ? (
                        <span className="crust-badge">
                          {isPaid ? o.status : 'Awaiting Payment'}
                        </span>
                      ) : (
                        <select
                          value={o.status}
                          disabled={savingId === o._id}
                          aria-label={`Status for order ${o._id.slice(-6)}`}
                          onChange={(e) => change(o._id, e.target.value)}
                        >
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      )}
                    </td>
                    <td data-label="" className="pizza-table-actions">
                      {viewTab === 'active' ? (
                        <button
                          type="button"
                          className="btn-action-edit"
                          disabled={savingId === o._id || !canArchive}
                          title={
                            canArchive
                              ? 'Remove from active queue and save in Order History'
                              : 'Set status to Sent to Delivery first to complete & archive'
                          }
                          onClick={() => moveToHistory(o)}
                        >
                          {canArchive ? 'Save to History' : 'In Progress'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn-action-edit"
                            disabled={savingId === o._id}
                            onClick={() => restoreFromHistory(o)}
                          >
                            Restore
                          </button>
                          <button
                            type="button"
                            className="btn-action-delete"
                            disabled={savingId === o._id}
                            onClick={() => deletePermanently(o)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
