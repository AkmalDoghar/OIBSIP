import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, rupees } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import InfinityPizzaOrbit from '../../components/InfinityPizzaOrbit';
import { SalesChart, OrderStatusChart } from '../../components/DashboardCharts';
import Spinner from '../../components/Spinner';

const QUICK_ACTIONS = [
  { to: '/admin/orders', title: 'Live Orders', desc: 'Advance kitchen & delivery status', tone: 'ember' },
  { to: '/admin/menu', title: 'Menu Studio', desc: 'Add or update artisan pizzas', tone: 'gold' },
  { to: '/admin/inventory', title: 'Stock Pantry', desc: 'Restock ingredients & thresholds', tone: 'basil' },
  { to: '/admin/coupons', title: 'Promo Coupons', desc: 'Launch seasonal discount codes', tone: 'violet' },
  { to: '/admin/reviews', title: 'Reviews & Inbox', desc: 'Read customer contact messages & ratings', tone: 'ember' },
  { to: '/admin/settings', title: 'Store Settings', desc: 'Configure delivery ETA & alerts', tone: 'basil' },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [pizzas, setPizzas] = useState([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [overviewRes, pizzasRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/pizzas'),
      ]);
      setData(overviewRes.data.data);
      setPizzas(pizzasRes.data.data || []);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard(false);
  }, []);

  if (error) return <div className="alert error" role="alert">{error}</div>;
  if (!data) return <Spinner label="Loading live MongoDB dashboard" />;

  const {
    kpis,
    dailySales = [],
    statusBreakdown = {},
    topPizzas = [],
    lowStockItems = [],
    recentOrders = [],
  } = data;

  const firstName = user?.name ? user.name.split(' ')[0] : 'Admin';

  return (
    <div className="page-stack">
      {/* 2. Executive Command Banner */}
      <section className="hero-banner compact admin-welcome-banner admin-exec-banner">
        <div className="hero-copy">
          <div className="admin-banner-top-row">
            <span className="bento-live-pill">
              <span className="pulse-dot" aria-hidden="true" />
              <span>LIVE KITCHEN CONSOLE</span>
            </span>
            <span className="admin-mobile-status-pill">
              {kpis.pendingKitchen} Active &bull; {kpis.unreadMessages || 0} Unread
            </span>
          </div>

          <h1>Welcome back, <span>{firstName}</span></h1>
          <p className="hero-lead">
            {kpis.pendingKitchen > 0
              ? `${kpis.pendingKitchen} paid orders moving through oven prep & courier dispatch.`
              : 'All orders clear. Live sales, stock alerts, and customer inbox synced from MongoDB.'}
          </p>

          <div className="hero-ctas compact-ctas">
            <Link to="/admin/orders" className="btn">Orders →</Link>
            <Link to="/admin/menu" className="btn btn-outline-light">+ Add Pizza</Link>
            <Link to="/admin/reviews" className="btn btn-outline-light">
              Inbox {kpis.unreadMessages > 0 ? `(${kpis.unreadMessages})` : ''}
            </Link>
            <button
              type="button"
              className="btn btn-outline-light"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
            >
              {refreshing ? 'Syncing…' : '↻ Sync'}
            </button>
          </div>
        </div>

        <div className="admin-banner-hud">
          <div className="admin-hud-emblem">
            <img src={pizzas[0]?.image || '/images/hero-pizza.jpg'} alt="" aria-hidden="true" />
            <div>
              <span className="section-kicker" style={{ marginBottom: 2 }}>STORE HEALTH</span>
              <strong>{kpis.pizzaCount} Live Pizzas &bull; {kpis.activeCoupons} Promos</strong>
            </div>
          </div>

          <div className="admin-hud-stats">
            <div className="admin-hud-tile">
              <strong>{kpis.pendingKitchen}</strong>
              <span>Kitchen Active</span>
            </div>
            <div className="admin-hud-tile">
              <strong>{kpis.unreadMessages || 0}</strong>
              <span>Unread Inbox</span>
            </div>
            <div className="admin-hud-tile">
              <strong>{rupees(kpis.avgOrderValue)}</strong>
              <span>Avg Ticket</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Real MongoDB Statistics Cards */}
      <section className="kpi-strip">
        <article className="card kpi-mini">
          <span className="kpi-icon">₹</span>
          <div>
            <strong>{rupees(kpis.totalRevenue)}</strong>
            <span>Total Paid Revenue</span>
          </div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">#</span>
          <div>
            <strong>{kpis.totalOrders}</strong>
            <span>Paid Orders ({kpis.pendingKitchen} active)</span>
          </div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">@</span>
          <div>
            <strong>{kpis.customerCount}</strong>
            <span>Registered Customers</span>
          </div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">!</span>
          <div>
            <strong>{kpis.lowStockCount}</strong>
            <span>Low-Stock Alerts (Avg {rupees(kpis.avgOrderValue)})</span>
          </div>
        </article>
      </section>

      {/* 4. Sales Chart + Order Status Chart */}
      <div className="charts-2col">
        <SalesChart dailySales={dailySales} />
        <OrderStatusChart statusBreakdown={statusBreakdown} />
      </div>

      {/* 5. Recent Orders Table + 6. Top Selling Pizzas */}
      <div className="admin-data-grid">
        <section className="card">
          <div className="band-header">
            <div>
              <span className="section-kicker">LATEST TRANSACTIONS</span>
              <h2>Recent Orders Table</h2>
            </div>
            <Link to="/admin/orders" className="btn btn-ghost btn-sm-card">All Orders →</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="empty">No paid orders recorded in MongoDB yet.</p>
          ) : (
            <div className="table-wrap mobile-scroll-box">
              <table className="data mobile-cards">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => {
                    const itemCount = Array.isArray(o.cartItems) && o.cartItems.length > 0
                      ? o.cartItems.reduce((s, i) => s + (i.quantity || 1), 0)
                      : 1;
                    return (
                      <tr key={o._id}>
                        <td data-label="Order"><strong>#{o._id.slice(-6)}</strong></td>
                        <td data-label="Customer">{o.user?.name || 'Customer'}</td>
                        <td data-label="Items">{itemCount} {itemCount === 1 ? 'pizza' : 'pizzas'}</td>
                        <td data-label="Total"><strong>{rupees(o.totalPrice)}</strong></td>
                        <td data-label="Status"><span className="crust-badge">{o.status}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="band-header">
            <div>
              <span className="section-kicker">MONGODB BESTSELLERS</span>
              <h2>Top Selling Pizzas</h2>
            </div>
            <Link to="/admin/analytics" className="btn btn-ghost btn-sm-card">Full Report →</Link>
          </div>
          {topPizzas.length === 0 ? (
            <p className="empty">Complete an order to rank top-selling pizzas from real sales.</p>
          ) : (
            <ul className="top-pizza-list mobile-scroll-box">
              {topPizzas.slice(0, 5).map((p, idx) => (
                <li key={p.name + idx} className="top-pizza-row">
                  <span className="rank-pill">#{idx + 1}</span>
                  <img src={p.image || '/images/pizza-margherita.jpg'} alt={p.name} className="top-pizza-thumb" />
                  <div className="top-pizza-meta">
                    <strong>{p.name}</strong>
                    <span>{p.category} &bull; {p.count} sold</span>
                  </div>
                  <strong className="price">{rupees(p.revenue)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 7. Quick Actions + Low-Stock Watchlist */}
      <div className="admin-data-grid">
        <section className="category-section-band band-basil">
          <div className="band-header">
            <div>
              <span className="section-kicker">SHORTCUTS</span>
              <h2>Quick Actions</h2>
            </div>
          </div>
          <div className="quick-actions-grid">
            {QUICK_ACTIONS.map((act) => (
              <Link key={act.to} to={act.to} className={`quick-action-tile tone-${act.tone}`}>
                <strong>{act.title}</strong>
                <span>{act.desc}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="band-header">
            <div>
              <span className="section-kicker">PANTRY MONITOR</span>
              <h2>Low-Stock Watchlist</h2>
            </div>
            <Link to="/admin/inventory" className="btn btn-ghost btn-sm-card">Inventory →</Link>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="empty">All pantry ingredients are stocked above threshold!</p>
          ) : (
            <ul className="simple-list mobile-scroll-box">
              {lowStockItems.map((i) => (
                <li key={i._id} className="row">
                  <span>{i.name} <small className="muted">({i.category})</small></span>
                  <span className="badge">{i.quantity} left</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
