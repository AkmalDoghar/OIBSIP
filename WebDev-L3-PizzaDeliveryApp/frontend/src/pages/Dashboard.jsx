import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import OrderTracker from '../components/OrderTracker';
import InfinityPizzaOrbit from '../components/InfinityPizzaOrbit';
import { NavIcons } from '../components/Icons';
import Spinner from '../components/Spinner';

const POLL_MS = 30000;

export default function Dashboard() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [pizzas, setPizzas] = useState(null);
  const [categories, setCategories] = useState([]);
  const [activeCat, setActiveCat] = useState('All');
  const [orders, setOrders] = useState(null);
  const [orderCount, setOrderCount] = useState(null);
  const [offers, setOffers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [storeStats, setStoreStats] = useState(null);
  const [trackInput, setTrackInput] = useState('');
  const [addedId, setAddedId] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!user) return;
    try {
      if (document.visibilityState !== 'visible') return;
      const { data } = await api.get('/orders/my', { params: { limit: 10 } });
      setOrders(data.data);
      setOrderCount(data.pagination?.total ?? data.data.length);
    } catch (err) {
      setError(errMsg(err));
    }
  }, [user]);

  useEffect(() => {
    Promise.all([
      api.get('/pizzas'),
      api.get('/categories'),
      api.get('/offers'),
      api.get('/store/stats'),
      api.get('/reviews'),
    ])
      .then(([pizzasRes, catsRes, offersRes, statsRes, reviewsRes]) => {
        setPizzas(pizzasRes.data.data || []);
        setCategories(catsRes.data.data || []);
        setOffers(offersRes.data.data || []);
        setStoreStats(statsRes.data.data || null);
        setReviews(reviewsRes.data.data || []);
      })
      .catch((e) => setError(errMsg(e)));

    if (user) {
      loadOrders();
    }
  }, [user, loadOrders]);

  const hasActiveOrders = orders === null || orders.some((order) => order.status !== 'Sent to Delivery');

  useEffect(() => {
    if (!user || !hasActiveOrders) return undefined;

    const refreshVisibleOrders = () => {
      if (document.visibilityState === 'visible') loadOrders();
    };
    const timer = window.setInterval(refreshVisibleOrders, POLL_MS);
    document.addEventListener('visibilitychange', refreshVisibleOrders);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisibleOrders);
    };
  }, [user, hasActiveOrders, loadOrders]);

  const filteredPizzas = useMemo(() => {
    if (!pizzas) return [];
    const list =
      activeCat === 'All'
        ? pizzas
        : pizzas.filter((p) => (p.category || 'Classics').toLowerCase() === activeCat.toLowerCase());
    return list.slice(0, 4);
  }, [pizzas, activeCat]);

  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;

  const handleAdd = (p) => {
    if (!p?.base?._id || !p?.sauce?._id || !p?.cheese?._id) {
      setError('This pizza is currently unavailable because one of its ingredients is missing.');
      return;
    }
    addToCart({
      pizzaId: p._id,
      name: p.name,
      image: p.image,
      baseId: p.base._id,
      baseName: p.base.name,
      sauceId: p.sauce._id,
      sauceName: p.sauce.name,
      cheeseId: p.cheese._id,
      cheeseName: p.cheese.name,
      vegetableIds: (p.vegetables || []).map((v) => v._id),
      vegetableNames: (p.vegetables || []).map((v) => v.name),
      unitPrice: p.price,
      quantity: 1,
    });
    setAddedId(p._id);
    setTimeout(() => setAddedId(''), 1200);
  };

  const handleQuickTrack = (e) => {
    e.preventDefault();
    const clean = trackInput.trim();
    navigate(clean ? `/track?id=${encodeURIComponent(clean)}` : '/track');
  };

  const handleCopyCode = (code) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1500);
  };

  const latestOrder = user && orders && orders.length > 0 ? orders[0] : null;
  const ratingValue = storeStats
    ? storeStats.reviewCount > 0
      ? `${storeStats.avgRating} / 5`
      : 'New'
    : '—';
  const ratingLabel =
    storeStats && storeStats.reviewCount > 0
      ? `${storeStats.reviewCount} verified reviews`
      : 'Kitchen Rating';

  return (
    <div className="bento-dashboard">
      {/* 1. Full-Width Command Hero Banner */}
      <section className="bento-hero">
        <div className="bento-hero-copy">
          <div className="bento-live-pill">
            <span className="pulse-dot" aria-hidden="true" />
            <span>
              {user
                ? `WELCOME BACK, ${user.name.split(' ')[0].toUpperCase()} • WOOD-FIRED KITCHEN OPEN`
                : 'STONE-BAKED AT 485°C • LIVE KITCHEN OPEN'}
            </span>
          </div>

          <h1>
            Artisan Pizza,
            <span> Baked Fresh</span> &amp; Delivered Hot.
          </h1>
          <p className="hero-lead">
            48-hour fermented dough, San Marzano tomato sauce, and chef-crafted toppings — straight from our brick oven to your door.
          </p>

          <div className="hero-ctas compact-ctas">
            <Link to="/order" className="btn">Explore Menu →</Link>
            <Link to="/build" className="btn btn-outline-light">Craft Custom Pizza</Link>
          </div>

          <div className="hero-quick-tags">
            <span className="quick-tag-label">Popular:</span>
            {(categories.length > 0 ? categories.slice(0, 4) : [{ _id: '1', name: 'Classics' }, { _id: '2', name: 'Chef Specials' }]).map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`hero-chip ${activeCat === cat.name ? 'active' : ''}`}
                onClick={() => {
                  setActiveCat(cat.name);
                  document.getElementById('bento-menu-spotlight')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="hero-orbit-col">
          <InfinityPizzaOrbit pizzas={pizzas || []} />
        </div>
      </section>

      {/* 2. Real-Time MongoDB Metric Tiles */}
      <section className="bento-kpi-row">
        <article className="bento-kpi-tile tone-ember">
          <div className="bento-kpi-ico">{NavIcons.orders}</div>
          <div className="bento-kpi-body">
            <strong>{user ? (orderCount ?? '—') : (storeStats ? storeStats.totalOrders : '—')}</strong>
            <span>{user ? 'Your Paid Orders' : 'Live Store Orders'}</span>
          </div>
        </article>

        <article className="bento-kpi-tile tone-gold">
          <div className="bento-kpi-ico">{NavIcons.reviews}</div>
          <div className="bento-kpi-body">
            <strong>{ratingValue}</strong>
            <span>{ratingLabel}</span>
          </div>
        </article>

        <article className="bento-kpi-tile tone-basil">
          <div className="bento-kpi-ico">{NavIcons.menu}</div>
          <div className="bento-kpi-body">
            <strong>{pizzas ? pizzas.length : (storeStats ? storeStats.pizzaCount : '—')}</strong>
            <span>Signature Pizzas</span>
          </div>
        </article>

        <article className="bento-kpi-tile tone-violet">
          <div className="bento-kpi-ico">{NavIcons.delivery}</div>
          <div className="bento-kpi-body">
            <strong>{storeStats ? `${storeStats.avgDeliveryMinutes} min` : '—'}</strong>
            <span>Express Delivery ETA</span>
          </div>
        </article>
      </section>

      {error && <div className="alert error" role="alert">{error}</div>}

      {/* 3. Signature Creations with Live Category Switcher */}
      <section id="bento-menu-spotlight" className="category-section-band band-ember">
        <div className="bento-band-top">
          <div>
            <span className="section-kicker">CHEF&apos;S SHOWCASE</span>
            <h2>Signature Creations</h2>
          </div>

          <div className="bento-filter-tabs" role="tablist" aria-label="Filter dashboard pizzas">
            <button
              type="button"
              role="tab"
              aria-selected={activeCat === 'All'}
              className={`bento-tab ${activeCat === 'All' ? 'active' : ''}`}
              onClick={() => setActiveCat('All')}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c._id}
                type="button"
                role="tab"
                aria-selected={activeCat === c.name}
                className={`bento-tab ${activeCat === c.name ? 'active' : ''}`}
                onClick={() => setActiveCat(c.name)}
              >
                {c.name}
              </button>
            ))}
          </div>

          <Link to="/order" className="btn btn-small">View All →</Link>
        </div>

        {!pizzas ? (
          <Spinner label="Loading fresh oven menu" />
        ) : filteredPizzas.length === 0 ? (
          <p className="empty">No pizzas found in this category right now.</p>
        ) : (
          <div className="grid grid-3-4 mobile-scroll-box">
            {filteredPizzas.map((p) => (
              <article className="card pizza with-img bento-pizza-card" key={p._id}>
                <div className="pizza-media">
                  <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} loading="lazy" />
                  <span className="crust-badge overlay">{p.category}</span>
                  {p.isFeatured && <span className="featured-ribbon">Chef&apos;s Pick</span>}
                </div>
                <div className="pizza-body">
                  <h3>{p.name}</h3>
                  <p className="muted small pizza-desc-clamp">
                    {p.description || `${p.base?.name || 'Hand-tossed'} with ${p.cheese?.name || 'mozzarella'}`}
                  </p>
                  <div className="row pizza-foot">
                    <strong className="price">{rupees(p.price)}</strong>
                    <button
                      type="button"
                      className="btn btn-sm-card"
                      disabled={!p.available}
                      onClick={() => handleAdd(p)}
                    >
                      {!p.available ? 'Sold out' : addedId === p._id ? 'Added ✓' : '+ Add'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 4. Three-Column Interactive Bento Utility Row */}
      <section className="bento-utility-row">
        {/* Card A: Custom Studio */}
        <article className="card bento-utility-card bento-studio-card">
          <span className="section-kicker">CUSTOM STUDIO</span>
          <h3>Design Your Own Pie</h3>
          <p className="muted small">
            Combine artisan dough, gourmet sauces, melted cheeses &amp; crisp garden toppings with live pricing.
          </p>
          <div className="studio-steps-preview">
            <span>01. Crust</span>
            <span>02. Sauce</span>
            <span>03. Cheese</span>
            <span>04. Toppings</span>
          </div>
          <Link to="/build" className="btn btn-full">Launch Pizza Builder →</Link>
        </article>

        {/* Card B: Live Order Tracker */}
        <article className="card bento-utility-card">
          <div className="band-header">
            <div>
              <span className="section-kicker">REAL-TIME TRACKING</span>
              <h3>Track Your Order</h3>
            </div>
            <span className="bento-mini-ico">{NavIcons.track}</span>
          </div>

          {latestOrder ? (
            <>
              <p className="muted small">
                Order <strong>#{latestOrder._id.slice(-6)}</strong> &bull; {latestOrder.status}
              </p>
              <OrderTracker status={latestOrder.status} />
              <Link to={`/track?id=${latestOrder._id.slice(-6)}`} className="btn btn-full">
                Open Live Map &amp; Status →
              </Link>
            </>
          ) : (
            <>
              <p className="muted small">
                Paste your 6-character Order ID to watch oven prep &amp; courier dispatch live.
              </p>
              <form className="quick-track-form" onSubmit={handleQuickTrack}>
                <input
                  type="text"
                  placeholder="Order ID (e.g. a1b2c3)"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                />
                <button type="submit" className="btn btn-full">Track Live →</button>
              </form>
            </>
          )}
        </article>

        {/* Card C: Coupon Vault */}
        <article className="card bento-utility-card">
          <div className="band-header">
            <div>
              <span className="section-kicker">ACTIVE DEALS</span>
              <h3>Coupon Vault</h3>
            </div>
            <Link to="/offers" className="toast-link">All Deals →</Link>
          </div>

          {offers.length === 0 ? (
            <p className="muted small">No active promo codes at this moment. Check back soon!</p>
          ) : (
            <div className="bento-coupon-list">
              {offers.slice(0, 2).map((off) => (
                <div className="bento-coupon-row" key={off._id || off.code}>
                  <div className="bento-coupon-info">
                    <span className="promo-badge-pill">{off.discountPercent}% OFF</span>
                    <strong>{off.title}</strong>
                  </div>
                  <button
                    type="button"
                    className="copy-code-btn"
                    onClick={() => handleCopyCode(off.code)}
                  >
                    <code>{off.code}</code>
                    <span>{copiedCode === off.code ? 'Copied ✓' : 'Copy'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* 5. Customer Reviews Strip (Live from MongoDB) */}
      <section className="category-section-band band-basil">
        <div className="band-header">
          <div>
            <span className="section-kicker">GUEST FEEDBACK</span>
            <h2>Fresh From Our Community</h2>
          </div>
          <div className="row">
            <Link to="/contact#review" className="btn btn-small">Write a Review ★</Link>
            <Link to="/contact" className="btn btn-ghost btn-sm-card">Contact Support</Link>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="empty">
            No customer reviews posted yet — order your favorite pie or click &ldquo;Write a Review&rdquo; to share your thoughts!
          </div>
        ) : (
          <div className="grid grid-3-4 mobile-scroll-box">
            {reviews.slice(0, 4).map((rev) => (
              <article className="card bento-review-card" key={rev._id}>
                <div className="review-stars">{'★'.repeat(Math.max(1, Math.min(5, rev.rating || 5)))}</div>
                <p className="small">&ldquo;{rev.comment}&rdquo;</p>
                <span className="muted small">— {rev.user?.name || 'Verified Customer'}</span>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
