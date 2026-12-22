import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import OrderTracker from '../components/OrderTracker';
import Modal from '../components/Modal';
import SearchToolbar from '../components/SearchToolbar';
import Spinner from '../components/Spinner';

const POLL_MS = 30000;
const PAGE_SIZE = 10;

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, hasActiveOrders: false });
  const [error, setError] = useState('');
  const [reviewOrder, setReviewOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    try {
      const { data } = await api.get('/orders/my', {
        params: { page, limit: PAGE_SIZE, search: debouncedSearch || undefined },
      });
      if (currentRequestId !== requestId.current) return;
      setOrders(data.data);
      setPagination(data.pagination || {
        page,
        pages: 1,
        total: data.data.length,
        hasActiveOrders: data.data.some((order) => order.status !== 'Sent to Delivery'),
      });
      setError('');
    } catch (e) {
      if (currentRequestId === requestId.current) setError(errMsg(e));
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const shouldPoll = page === 1
    && !search.trim()
    && !debouncedSearch
    && (orders === null || pagination.hasActiveOrders);

  useEffect(() => {
    if (!shouldPoll) return undefined;

    const refreshVisibleOrders = () => {
      if (document.visibilityState === 'visible') load();
    };
    const timer = window.setInterval(refreshVisibleOrders, POLL_MS);
    document.addEventListener('visibilitychange', refreshVisibleOrders);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisibleOrders);
    };
  }, [load, shouldPoll]);

  useEffect(() => () => {
    requestId.current += 1;
  }, []);

  const submitReview = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/reviews', { orderId: reviewOrder._id, rating, comment });
      setMsg('Thank you! Your review has been published.');
      setReviewOrder(null);
      setComment('');
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">ORDER HISTORY</span>
          <h1>My Orders &amp; Live Status</h1>
        </div>
        <Link to="/order" className="btn">Order Again</Link>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search your orders by #ID, pizza name, or delivery status..."
        countLabel={orders ? `${pagination.total} orders` : undefined}
      />

      {error && <div className="alert error" role="alert">{error}</div>}
      {msg && <div className="alert success" role="status">{msg}</div>}

      {!orders ? (
        <Spinner label="Loading your order history" />
      ) : orders.length === 0 ? (
        <p className="empty">No matching orders found.</p>
      ) : (
        <div className="page-stack mobile-scroll-box" style={{ gap: '1rem' }}>
        {orders.map((o) => {
          const summary = Array.isArray(o.cartItems) && o.cartItems.length > 0
            ? o.cartItems.map((c) => `${c.quantity}× ${c.name}`).join(', ')
            : [o.items.base.name, o.items.sauce.name, o.items.cheese.name].join(' · ');

          return (
            <article className="card order" key={o._id}>
              <div className="row">
                <div>
                  <strong>Order #{o._id.slice(-6)}</strong>
                  <div className="muted small">{new Date(o.createdAt).toLocaleString()}</div>
                </div>
                <div className="row">
                  <strong className="price">{rupees(o.totalPrice)}</strong>
                  <Link to={`/track?id=${o._id.slice(-6)}`} className="btn btn-ghost btn-sm-card">Track</Link>
                  <button type="button" className="btn btn-small" onClick={() => setReviewOrder(o)}>Rate ★</button>
                </div>
              </div>
              <p className="muted small">{summary}</p>
              {o.couponCode && (
                <p className="small" style={{ color: 'var(--basil)' }}>
                  Coupon {o.couponCode} saved {rupees(o.discountAmount || 0)}
                </p>
              )}
              <OrderTracker status={o.status} />
            </article>
          );
        })}
        </div>
      )}

      {orders && pagination.pages > 1 && (
        <div className="row center-row" aria-label="Order history pagination">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
          >
            Previous
          </button>
          <span className="muted small">Page {pagination.page} of {pagination.pages}</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPage((current) => Math.min(pagination.pages, current + 1))}
            disabled={page >= pagination.pages}
          >
            Next
          </button>
        </div>
      )}

      <Modal open={Boolean(reviewOrder)} onClose={() => setReviewOrder(null)}>
        {reviewOrder && (
          <form className="card modal-box" onSubmit={submitReview}>
            <span className="section-kicker">FEEDBACK</span>
            <h2>Rate Order #{reviewOrder._id.slice(-6)}</h2>
            <div className="field">
              <label htmlFor="ratingSelect">Star Rating</label>
              <select id="ratingSelect" className="menu-search" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                <option value="5">★★★★★ (5 — Amazing)</option>
                <option value="4">★★★★☆ (4 — Great)</option>
                <option value="3">★★★☆☆ (3 — Good)</option>
                <option value="2">★★☆☆☆ (2 — Fair)</option>
                <option value="1">★☆☆☆☆ (1 — Poor)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="revComment">Your Review</label>
              <textarea
                id="revComment"
                rows="3"
                className="text-area-field"
                placeholder="How was the crust, toppings, and delivery speed?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
            </div>
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setReviewOrder(null)}>Cancel</button>
              <button type="submit" className="btn">Submit Review</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
