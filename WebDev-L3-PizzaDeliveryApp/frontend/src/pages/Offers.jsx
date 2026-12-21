import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import { useCart } from '../context/CartContext';
import SearchToolbar from '../components/SearchToolbar';
import Spinner from '../components/Spinner';

export default function Offers() {
  const [coupons, setCoupons] = useState(null);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState('');
  const [error, setError] = useState('');
  const { setAppliedCoupon, cartSubtotal } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/offers').then((r) => setCoupons(r.data.data)).catch((e) => setError(errMsg(e)));
  }, []);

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

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(''), 1400);
    } catch {}
  };

  const applyAndGo = (c) => {
    setAppliedCoupon({
      code: c.code,
      discountPercent: c.discountPercent,
      minOrder: c.minOrder || 0,
      maxDiscount: c.maxDiscount || 0,
      title: c.title,
    });
    navigate('/cart');
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">DEALS &amp; PROMOTIONS</span>
          <h1>Hot Wood-Fired Offers</h1>
          <p className="muted">Copy any promo code or apply it directly to your cart before checkout.</p>
        </div>
      </section>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search offers by promo code or discount deal..."
        countLabel={coupons ? `${filteredCoupons.length} offers` : undefined}
      />

      {error && <div className="alert error" role="alert">{error}</div>}
      {!coupons ? (
        <Spinner label="Loading offers" />
      ) : filteredCoupons.length === 0 ? (
        <p className="empty">No matching promo codes right now.</p>
      ) : (
        <div className="grid mobile-scroll-box">
          {filteredCoupons.map((c) => (
            <article className="card offer-card" key={c._id}>
              <div className="offer-badge">{c.discountPercent}% OFF</div>
              <h3>{c.title}</h3>
              <p className="muted">{c.description}</p>
              <div className="offer-meta small muted">
                <span>Min order: {rupees(c.minOrder || 0)}</span>
                {c.maxDiscount > 0 && <span>Max discount: {rupees(c.maxDiscount)}</span>}
              </div>
              <div className="offer-code-row">
                <code className="coupon-chip">{c.code}</code>
                <button type="button" className="btn btn-ghost btn-sm-card" onClick={() => copyCode(c.code)}>
                  {copied === c.code ? 'Copied ✓' : 'Copy'}
                </button>
                <button type="button" className="btn btn-sm-card" onClick={() => applyAndGo(c)}>
                  {cartSubtotal > 0 ? 'Apply to Cart' : 'Use Code'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
