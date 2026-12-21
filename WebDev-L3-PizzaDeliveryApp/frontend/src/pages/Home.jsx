import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

export default function Home() {
  const { user } = useAuth();
  const [pizzas, setPizzas] = useState(null);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState('');
  const [heroSearch, setHeroSearch] = useState('');
  const { addToCart } = useCart();
  const navigate = useNavigate();

  // Redirect logged-in customers straight to their Dashboard, and admins to Admin Dashboard
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'user') return <Navigate to="/dashboard" replace />;

  useEffect(() => {
    api
      .get('/pizzas')
      .then((res) => setPizzas(res.data.data))
      .catch((err) => setError(errMsg(err)));
  }, []);

  const handleHeroSearchChange = (val) => {
    setHeroSearch(val);
    if (val.trim().toLowerCase() === 'admin') {
      navigate('/admin/login');
    }
  };

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    if (q.toLowerCase() === 'admin') {
      navigate('/admin/login');
      return;
    }
    navigate(q ? `/order?q=${encodeURIComponent(q)}` : '/order');
  };

  const handleQuickAdd = (p) => {
    addToCart({
      name: p.name,
      image: p.image,
      baseId: p.base._id,
      baseName: p.base.name,
      sauceId: p.sauce._id,
      sauceName: p.sauce.name,
      cheeseId: p.cheese._id,
      cheeseName: p.cheese.name,
      vegetableIds: p.vegetables.map((v) => v._id),
      vegetableNames: p.vegetables.map((v) => v.name),
      unitPrice: p.price,
      quantity: 1,
    });
    setAddedId(p._id);
    setTimeout(() => setAddedId(''), 1200);
  };

  return (
    <div className="home-stack">
      {/* Hero Banner with Real Pizza Photography */}
      <section className="hero-banner with-photo">
        <div className="hero-copy">
          <span className="hero-kicker">WELCOME TO OVENLY</span>
          <h1>Delicious Pizza,<br />Delivered <span>Fast!</span></h1>
          <p className="hero-lead">
            Hot. Fresh. Irresistible. Craft your own wood-fired pizza from 22 fresh ingredients or pick a chef classic and track every slice live.
          </p>
          <form className="hero-search-bar" onSubmit={handleHeroSearchSubmit}>
            <input
              type="search"
              placeholder="Search for pizzas, sauces..."
              value={heroSearch}
              onChange={(e) => handleHeroSearchChange(e.target.value)}
              aria-label="Search menu"
            />
            <button type="submit" className="btn">Search</button>
          </form>
          <div className="hero-ctas">
            <Link to="/order" className="btn btn-lg">Order Now →</Link>
            <Link to="/build" className="btn btn-outline-light btn-lg">Build Custom Pizza</Link>
          </div>
        </div>

        <div className="hero-photo-frame">
          <img
            src="/images/hero-pizza.jpg"
            alt="Wood-fired artisan Margherita pizza fresh from the stone oven"
            className="hero-pizza-img"
          />
          <div className="hero-promo-float">
            <span className="promo-tag">FIRST ORDER DEAL</span>
            <strong>Get 20% OFF</strong>
            <code>WELCOME20</code>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="kpi-strip">
        <article className="card kpi-mini">
          <span className="kpi-icon">🍕</span>
          <div><strong>125+</strong><span>Daily Stone-Oven Bakes</span></div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">★</span>
          <div><strong>4.9</strong><span>Customer Rating</span></div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">🌿</span>
          <div><strong>22+</strong><span>Fresh Toppings</span></div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">⏱</span>
          <div><strong>30 min</strong><span>Avg Delivery Time</span></div>
        </article>
      </section>

      {/* Popular Pizzas with Photos */}
      <section>
        <div className="section-head row">
          <div>
            <span className="section-kicker">CHEF SIGNATURES</span>
            <h2>🔥 Popular Pizzas</h2>
          </div>
          <Link to="/order" className="btn btn-small">View All →</Link>
        </div>

        {error && <div className="alert error" role="alert">{error}</div>}
        {!pizzas ? (
          <Spinner label="Warming up the menu" />
        ) : (
          <div className="grid">
            {pizzas.slice(0, 4).map((p) => (
              <article className="card pizza with-img" key={p._id}>
                <div className="pizza-media">
                  <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} loading="lazy" />
                  <span className="crust-badge overlay">{p.category}</span>
                </div>
                <div className="pizza-body">
                  <h3>{p.name}</h3>
                  <p className="muted small">{p.description}</p>
                  <div className="row pizza-foot">
                    <strong className="price">{rupees(p.price)}</strong>
                    <button
                      type="button"
                      className="btn btn-sm-card"
                      disabled={!p.available}
                      onClick={() => handleQuickAdd(p)}
                    >
                      {!p.available ? 'Sold out' : addedId === p._id ? 'Added ✓' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3-Step Craft */}
      <section className="craft-steps">
        <div className="section-head">
          <span className="section-kicker">HOW OVENLY WORKS</span>
          <h2>From dough to doorstep in three steps</h2>
        </div>
        <div className="craft-grid">
          <article className="craft-card">
            <span className="craft-num">01</span>
            <h3>Choose or Custom Build</h3>
            <p className="muted">Pick a signature favorite or customize base, sauce, cheese, and crisp vegetables.</p>
          </article>
          <article className="craft-card">
            <span className="craft-num">02</span>
            <h3>Apply Deals &amp; Pay</h3>
            <p className="muted">Apply promo codes like <code>WELCOME20</code> in your cart and pay securely.</p>
          </article>
          <article className="craft-card">
            <span className="craft-num">03</span>
            <h3>Live Order Tracking</h3>
            <p className="muted">Watch your order move from Order Received → In Kitchen → Sent to Delivery live.</p>
          </article>
        </div>
      </section>
    </div>
  );
}
