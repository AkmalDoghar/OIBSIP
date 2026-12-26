import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import { useCart } from '../context/CartContext';
import Spinner from '../components/Spinner';

const CATEGORY_TINTS = ['band-ember', 'band-basil', 'band-gold', 'band-violet'];

export default function OrderMenu() {
  const [searchParams] = useSearchParams();
  const [pizzas, setPizzas] = useState(null);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [catFilter, setCatFilter] = useState('All');
  const [addedId, setAddedId] = useState('');
  const [error, setError] = useState('');
  const { addToCart, cartCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    api.get('/pizzas').then((res) => setPizzas(res.data.data)).catch((err) => setError(errMsg(err)));
    api.get('/categories').then((res) => setCategories(res.data.data || [])).catch(() => {});
  }, []);

  const handleSearchChange = (val) => {
    setSearch(val);
    if (val.trim().toLowerCase() === 'admin') {
      navigate('/admin/login');
    }
  };

  const categoryNames = useMemo(() => {
    const names = categories.map((c) => c.name);
    if (pizzas) {
      pizzas.forEach((p) => {
        if (p.category && !names.includes(p.category)) names.push(p.category);
      });
    }
    return ['All', ...names];
  }, [categories, pizzas]);

  const filtered = useMemo(() => {
    if (!pizzas) return [];
    const q = search.trim().toLowerCase();
    return pizzas.filter((p) => {
      const matchCat = catFilter === 'All' || (p.category || 'Classics') === catFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sauce?.name.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [pizzas, search, catFilter]);

  const groupedSections = useMemo(() => {
    const map = new Map();
    for (const p of filtered) {
      const cat = p.category || 'Classics';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(p);
    }
    return [...map.entries()];
  }, [filtered]);

  const handleAdd = (p, goToCart = false) => {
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
    if (goToCart) {
      navigate('/cart');
      return;
    }
    setAddedId(p._id);
    setTimeout(() => setAddedId(''), 1200);
  };

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">OUR MENU</span>
          <h1>Artisan Pizzas by Category</h1>
        </div>
        <div className="row">
          <Link to="/build" className="btn btn-small">Build Custom Pizza</Link>
          <Link to="/cart" className="btn">View Cart ({cartCount})</Link>
        </div>
      </section>

      <div className="menu-toolbar card">
        <input
          type="search"
          className="menu-search"
          placeholder="Search pizzas, sauces, toppings..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <div className="crust-pills" role="group" aria-label="Filter by category">
          {categoryNames.map((c) => (
            <button
              key={c}
              type="button"
              className={`filter-chip ${catFilter === c ? 'active' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}
      {!pizzas ? (
        <Spinner label="Loading menu" />
      ) : groupedSections.length === 0 ? (
        <p className="empty">No pizzas match your filter. Try clearing the search or build your own!</p>
      ) : (
        <div className="category-bands-stack">
          {groupedSections.map(([catName, items], idx) => (
            <section className={`category-section-band ${CATEGORY_TINTS[idx % CATEGORY_TINTS.length]}`} key={catName}>
              <div className="band-header">
                <div>
                  <span className="section-kicker">CATEGORY</span>
                  <h2>{catName}</h2>
                </div>
                <span className="band-count">{items.length} {items.length === 1 ? 'Pizza' : 'Pizzas'}</span>
              </div>

              <div className="grid grid-3-4 mobile-scroll-box">
                {items.map((p) => (
                  <article className="card pizza with-img" key={p._id}>
                    <div className="pizza-media">
                      <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} loading="lazy" />
                      <span className="crust-badge overlay">{p.base?.name}</span>
                    </div>
                    <div className="pizza-body">
                      <h3>{p.name}</h3>
                      <p className="muted small">{p.description}</p>
                      <p className="muted small">
                        {p.sauce?.name} · {p.cheese?.name}
                        {p.vegetables?.length ? ` · ${p.vegetables.map((v) => v.name).join(', ')}` : ''}
                      </p>
                      <div className="row pizza-foot">
                        <strong className="price">{rupees(p.price)}</strong>
                        <div className="pizza-btns">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm-card"
                            disabled={!p.available}
                            onClick={() => handleAdd(p, false)}
                          >
                            {!p.available ? 'Sold out' : addedId === p._id ? 'Added ✓' : '+ Cart'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm-card"
                            disabled={!p.available}
                            onClick={() => handleAdd(p, true)}
                          >
                            Order Now
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
