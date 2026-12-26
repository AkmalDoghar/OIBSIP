import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import { loadRazorpay, loadSelection } from '../services/razorpay';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

export default function OrderSummary() {
  const { user } = useAuth();
  const { items: cartItems, appliedCoupon, clearCart } = useCart();
  const navigate = useNavigate();
  const selection = loadSelection();

  const [options, setOptions] = useState(null);
  const [menuPizzas, setMenuPizzas] = useState([]);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [sandboxModal, setSandboxModal] = useState(null);
  const [payMethod, setPayMethod] = useState('upi');
  const [address, setAddress] = useState({ street: '', city: '', phone: '', notes: '' });
  const orderIdRef = useRef(null);

  useEffect(() => {
    orderIdRef.current = null;
  }, [address, cartItems, appliedCoupon]);

  useEffect(() => {
    Promise.all([api.get('/pizzas/options'), api.get('/pizzas')])
      .then(([optRes, pizRes]) => {
        setOptions(optRes.data.data);
        setMenuPizzas(pizRes.data.data || []);
      })
      .catch((e) => setError(errMsg(e)));
  }, []);

  const hasCart = cartItems.length > 0;
  if (!hasCart && (!selection || !selection.baseId)) {
    return <Navigate to="/order" replace />;
  }
  if (!options) return error ? <div className="alert error">{error}</div> : <Spinner label="Preparing checkout" />;

  const find = (list, id) => list.find((i) => i._id === id);

  // Build normalized checkout lines from either Cart or single quick-selection
  const checkoutLines = hasCart
    ? cartItems.map((item) => {
        const base = find(options.bases, item.baseId);
        const sauce = find(options.sauces, item.sauceId);
        const cheese = find(options.cheeses, item.cheeseId);
        const vegetables = (item.vegetableIds || []).map((id) => find(options.vegetables, id)).filter(Boolean);
        const valid = Boolean(base && sauce && cheese);
        const parts = valid ? [base, sauce, cheese, ...vegetables] : [];
        const catalogMatch = item.pizzaId ? menuPizzas.find((mp) => mp._id === item.pizzaId) : null;
        const unitPrice =
          catalogMatch && typeof catalogMatch.customPrice === 'number' && catalogMatch.customPrice > 0
            ? catalogMatch.customPrice
            : parts.reduce((s, p) => s + p.price, 0);
        return {
          id: item.id,
          pizzaId: item.pizzaId || null,
          name: item.name,
          quantity: item.quantity,
          baseId: item.baseId,
          sauceId: item.sauceId,
          cheeseId: item.cheeseId,
          vegetableIds: vegetables.map((v) => v._id),
          summary: valid ? parts.map((p) => p.name).join(' · ') : 'Unavailable item',
          unitPrice,
          inStock: valid && parts.every((p) => p.inStock),
        };
      })
    : (() => {
        const base = find(options.bases, selection.baseId);
        const sauce = find(options.sauces, selection.sauceId);
        const cheese = find(options.cheeses, selection.cheeseId);
        const vegetables = (selection.vegetableIds || []).map((id) => find(options.vegetables, id)).filter(Boolean);
        const valid = Boolean(base && sauce && cheese);
        const parts = valid ? [base, sauce, cheese, ...vegetables] : [];
        return [
          {
            id: 'single',
            name: 'Custom Artisan Pizza',
            quantity: 1,
            baseId: selection.baseId,
            sauceId: selection.sauceId,
            cheeseId: selection.cheeseId,
            vegetableIds: vegetables.map((v) => v._id),
            summary: valid ? parts.map((p) => p.name).join(' · ') : 'Unavailable item',
            unitPrice: parts.reduce((s, p) => s + p.price, 0),
            inStock: valid && parts.every((p) => p.inStock),
          },
        ];
      })();

  const subtotal = checkoutLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const discountAmount = appliedCoupon && subtotal >= (appliedCoupon.minOrder || 0)
    ? (appliedCoupon.maxDiscount > 0
        ? Math.min(Math.round((subtotal * appliedCoupon.discountPercent) / 100), appliedCoupon.maxDiscount)
        : Math.round((subtotal * appliedCoupon.discountPercent) / 100))
    : 0;
  const total = Math.max(1, subtotal - discountAmount);
  const unavailableLine = checkoutLines.find((l) => !l.inStock);

  const finalizeSuccess = (orderId) => {
    if (hasCart) clearCart();
    sessionStorage.removeItem('ovenly_selection');
    navigate(`/success/${orderId}`, { replace: true });
  };

  const pay = async (ev) => {
    ev.preventDefault();
    if (!address.street.trim() || !address.city.trim() || address.phone.trim().length < 7) {
      setError('Please enter your street address, city, and a valid contact phone number.');
      return;
    }

    setError('');
    setPaying(true);

    try {
      if (!orderIdRef.current) {
        const { data } = await api.post('/orders', {
          cartItems: checkoutLines.map((l) => ({
            pizzaId: l.pizzaId || undefined,
            name: l.name,
            quantity: l.quantity,
            baseId: l.baseId,
            sauceId: l.sauceId,
            cheeseId: l.cheeseId,
            vegetableIds: l.vegetableIds,
          })),
          deliveryAddress: address,
          couponCode: appliedCoupon?.code || '',
        });
        orderIdRef.current = data.data._id;
      }

      const orderId = orderIdRef.current;
      const { data: p } = await api.post('/payment/create-order', { orderId });

      if (p.data.mode === 'sandbox') {
        setSandboxModal({ orderId, ...p.data });
        setPaying(false);
        return;
      }

      await loadRazorpay();
      const rzp = new window.Razorpay({
        key: p.data.keyId,
        amount: p.data.amount,
        currency: p.data.currency,
        name: 'Ovenly Pizza',
        description: `Order (${checkoutLines.length} item${checkoutLines.length > 1 ? 's' : ''})`,
        order_id: p.data.razorpayOrderId,
        prefill: { name: user.name, email: user.email, contact: address.phone },
        theme: { color: '#D8372B' },
        handler: async (resp) => {
          try {
            await api.post('/payment/verify', { orderId, ...resp });
            finalizeSuccess(orderId);
          } catch (err) {
            setError(errMsg(err));
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.on('payment.failed', (r) => {
        setError(r.error?.description || 'Payment failed. You can try again.');
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      setError(errMsg(err));
      setPaying(false);
    }
  };

  const confirmSandboxPayment = async () => {
    if (!sandboxModal) return;
    setPaying(true);
    setError('');
    try {
      await api.post('/payment/verify', {
        orderId: sandboxModal.orderId,
        razorpay_order_id: sandboxModal.razorpayOrderId,
        razorpay_payment_id: sandboxModal.sandboxPaymentId,
        razorpay_signature: sandboxModal.sandboxSignature,
      });
      setSandboxModal(null);
      finalizeSuccess(sandboxModal.orderId);
    } catch (err) {
      setError(errMsg(err));
      setSandboxModal(null);
      setPaying(false);
    }
  };

  const failSandboxPayment = async () => {
    if (!sandboxModal) return;
    setPaying(true);
    try {
      await api.post('/payment/fail', { orderId: sandboxModal.orderId });
    } catch {}
    setSandboxModal(null);
    setPaying(false);
    setError('Test payment failed (simulated). Click Pay to retry.');
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">CHECKOUT &amp; PAYMENT</span>
          <h1>Complete Your Order</h1>
        </div>
        <Link to="/cart" className="btn btn-ghost">Back to Cart</Link>
      </section>

      {error && <div className="alert error" role="alert">{error}</div>}
      {unavailableLine && (
        <div className="alert error">
          {unavailableLine.name} has an out-of-stock ingredient. <Link to="/cart">Update your cart</Link>.
        </div>
      )}

      <div className="checkout-grid">
        <form className="card" onSubmit={pay} noValidate>
          <h2>Delivery Details</h2>
          <div className="field">
            <label htmlFor="street">Street Address</label>
            <input
              id="street"
              type="text"
              placeholder="House / Street / Landmark"
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
              required
            />
          </div>
          <div className="form-two-col">
            <div className="field">
              <label htmlFor="city">City</label>
              <input
                id="city"
                type="text"
                placeholder="e.g. Lahore"
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                placeholder="+92 300 0000000"
                value={address.phone}
                onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="notes">Kitchen Notes (optional)</label>
            <input
              id="notes"
              type="text"
              placeholder="Extra crispy, ring bell on arrival..."
              value={address.notes}
              onChange={(e) => setAddress({ ...address, notes: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-full" disabled={paying || Boolean(unavailableLine)}>
            {paying ? 'Opening Razorpay Checkout…' : `Pay ${rupees(total)} via Razorpay (Test Mode) →`}
          </button>
        </form>

        <aside className="card">
          <h2>Order Summary</h2>
          <table className="summary">
            <tbody>
              {checkoutLines.map((l) => (
                <tr key={l.id}>
                  <td>
                    <strong>{l.quantity}× {l.name}</strong>
                    <div className="muted small">{l.summary}</div>
                  </td>
                  <td className="num">{rupees(l.unitPrice * l.quantity)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {discountAmount > 0 && (
                <tr>
                  <th scope="row">Coupon ({appliedCoupon.code})</th>
                  <td className="num" style={{ color: 'var(--basil)' }}>−{rupees(discountAmount)}</td>
                </tr>
              )}
              <tr>
                <th scope="row">Total Payable</th>
                <td className="num"><strong>{rupees(total)}</strong></td>
              </tr>
            </tfoot>
          </table>
          <p className="muted small">
            Protected by server-side price calculation and HMAC-SHA256 payment signature verification.
          </p>
        </aside>
      </div>

      {/* Razorpay Test Mode Checkout Modal (used when live/test Razorpay keys are placeholders) */}
      <Modal
        open={Boolean(sandboxModal)}
        labelledBy="sandboxPayTitle"
        onClose={() => { if (!paying) setSandboxModal(null); }}
      >
        {sandboxModal && (
          <div className="card modal-box rzp-modal">
            <div className="rzp-modal-head">
              <div>
                <span className="rzp-badge">RAZORPAY TEST MODE</span>
                <h2 id="sandboxPayTitle">Ovenly Pizza Checkout</h2>
              </div>
              <strong className="rzp-amount">{rupees(sandboxModal.amount / 100)}</strong>
            </div>

            <div className="rzp-method-tabs" role="tablist" aria-label="Test payment methods">
              {[
                ['upi', 'UPI / QR'],
                ['card', 'Test Card'],
                ['netbanking', 'Netbanking'],
                ['wallet', 'Wallet'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={payMethod === id}
                  className={`rzp-tab ${payMethod === id ? 'active' : ''}`}
                  onClick={() => setPayMethod(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="sandbox-details">
              <div><span>Gateway Order ID</span><code>{sandboxModal.razorpayOrderId}</code></div>
              <div><span>Customer</span><strong>{user.name} ({user.email})</strong></div>
              <div>
                <span>Test Instrument</span>
                <strong>
                  {payMethod === 'upi' && 'success@razorpay (UPI)'}
                  {payMethod === 'card' && 'Visa 4111 •••• •••• 1111'}
                  {payMethod === 'netbanking' && 'HDFC / SBI Test Bank'}
                  {payMethod === 'wallet' && 'Paytm / Freecharge Test'}
                </strong>
              </div>
            </div>

            <p className="muted small" style={{ marginBottom: '0.9rem' }}>
              Razorpay Test Mode active: click <strong>Success</strong> to verify HMAC-SHA256 signature, confirm the order, and update kitchen stock.
            </p>

            <div className="rzp-actions">
              <button type="button" className="btn btn-rzp-success" onClick={confirmSandboxPayment} disabled={paying}>
                {paying ? 'Confirming…' : 'Success'}
              </button>
              <button type="button" className="btn-action-delete" onClick={failSandboxPayment} disabled={paying}>
                Failure
              </button>
              <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => setSandboxModal(null)} disabled={paying}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
