import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api, { errMsg, rupees } from '../services/api';

export default function Cart() {
  const { items, cartCount, appliedCoupon, setAppliedCoupon, updateQuantity, removeFromCart, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [menuPizzas, setMenuPizzas] = useState([]);
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponMsg, setCouponMsg] = useState('');
  const [couponErr, setCouponErr] = useState('');

  useEffect(() => {
    api.get('/pizzas').then((r) => setMenuPizzas(r.data.data || [])).catch(() => {});
  }, []);

  const displayItems = useMemo(
    () =>
      items.map((item) => {
        const match = item.pizzaId ? menuPizzas.find((mp) => mp._id === item.pizzaId) : null;
        const unitPrice = match ? Number(match.price) : Number(item.unitPrice) || 0;
        return { ...item, unitPrice };
      }),
    [items, menuPizzas]
  );

  const liveSubtotal = useMemo(
    () => displayItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [displayItems]
  );

  const discountAmount = appliedCoupon
    ? (() => {
        if (liveSubtotal < (appliedCoupon.minOrder || 0)) return 0;
        const raw = Math.round((liveSubtotal * appliedCoupon.discountPercent) / 100);
        return appliedCoupon.maxDiscount > 0 ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
      })()
    : 0;

  const finalTotal = Math.max(0, liveSubtotal - discountAmount);

  const applyCoupon = async (e) => {
    e.preventDefault();
    setCouponErr('');
    setCouponMsg('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (!user) {
      setCouponErr('Please log in to validate promo codes.');
      return;
    }
    try {
      const { data } = await api.post('/coupons/validate', { code, subtotal: liveSubtotal });
      setAppliedCoupon(data.data);
      setCouponMsg(data.message);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponErr(errMsg(err));
    }
  };

  const handleCheckout = () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/summary' } } });
      return;
    }
    navigate('/summary');
  };

  if (items.length === 0) {
    return (
      <div className="card narrow center-card">
        <span className="section-kicker">YOUR CART</span>
        <h1>Your cart is empty</h1>
        <p className="muted">Explore our signature wood-fired pizzas or craft a custom pizza in 4 easy steps.</p>
        <div className="row center-row">
          <Link to="/order" className="btn">Browse Menu</Link>
          <Link to="/build" className="btn btn-ghost">Build a Pizza</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">YOUR CART</span>
          <h1>{cartCount} {cartCount === 1 ? 'Pizza' : 'Pizzas'} Ready for the Oven</h1>
        </div>
        <button type="button" className="btn btn-ghost" onClick={clearCart}>Clear Cart</button>
      </section>

      <div className="cart-layout">
        <section className="cart-items-col mobile-scroll-box">
          {displayItems.map((item) => (
            <article className="card cart-item" key={item.id}>
              <div className="cart-item-left">
                <img src={item.image || '/images/pizza-margherita.jpg'} alt={item.name} className="cart-thumb" />
                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p className="muted small">
                    {item.baseName} · {item.sauceName} · {item.cheeseName}
                    {item.vegetableNames?.length ? ` · ${item.vegetableNames.join(', ')}` : ''}
                  </p>
                  <strong className="price">{rupees(item.unitPrice)} each</strong>
                </div>
              </div>

              <div className="cart-item-controls">
                <div className="qty-stepper" aria-label={`Quantity for ${item.name}`}>
                  <button type="button" onClick={() => updateQuantity(item.id, -1)} aria-label="Decrease quantity">−</button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => updateQuantity(item.id, 1)} aria-label="Increase quantity">+</button>
                </div>
                <strong className="line-total">{rupees(item.unitPrice * item.quantity)}</strong>
                <button type="button" className="btn-remove-link" onClick={() => removeFromCart(item.id)}>Remove</button>
              </div>
            </article>
          ))}
        </section>

        <aside className="card cart-summary-col">
          <h2>Order Totals</h2>

          <form className="coupon-row" onSubmit={applyCoupon}>
            <input
              type="text"
              placeholder="Promo code (e.g. WELCOME20)"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            />
            <button type="submit" className="btn btn-small">Apply</button>
          </form>
          {couponErr && <p className="field-error">{couponErr}</p>}
          {couponMsg && <p className="small" style={{ color: 'var(--basil)' }}>{couponMsg}</p>}
          {appliedCoupon && (
            <div className="applied-chip">
              <span>Tag: <strong>{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% OFF)</span>
              <button type="button" onClick={() => { setAppliedCoupon(null); setCouponInput(''); setCouponMsg(''); }}>✕</button>
            </div>
          )}

          <dl className="totals-list">
            <div className="totals-row">
              <dt>Items ({cartCount})</dt>
              <dd>{rupees(liveSubtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="totals-row" style={{ color: 'var(--basil)' }}>
                <dt>Coupon Discount</dt>
                <dd>−{rupees(discountAmount)}</dd>
              </div>
            )}
            <div className="totals-row">
              <dt>Stone-Oven Packaging</dt>
              <dd>Free</dd>
            </div>
            <div className="totals-row grand">
              <dt>Total Payable</dt>
              <dd>{rupees(finalTotal)}</dd>
            </div>
          </dl>

          <button type="button" className="btn btn-full" onClick={handleCheckout}>
            {user ? 'Proceed to Checkout & Pay →' : 'Log in to Checkout →'}
          </button>
          <Link to="/order" className="btn btn-ghost btn-full">Add More Pizzas</Link>
        </aside>
      </div>
    </div>
  );
}
