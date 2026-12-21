import { useEffect, useState } from 'react';
import api, { errMsg, rupees } from '../../services/api';
import Spinner from '../../components/Spinner';

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/analytics').then((r) => setData(r.data.data)).catch((e) => setError(errMsg(e)));
  }, []);

  if (!data) return error ? <div className="alert error">{error}</div> : <Spinner label="Computing sales analytics" />;

  const maxStatus = Math.max(1, ...Object.values(data.statusBreakdown || {}));
  const maxPizza = Math.max(1, ...(data.topPizzas || []).map((p) => p.count));

  return (
    <div className="page-stack">
      <section className="page-head">
        <div>
          <span className="section-kicker">SALES &amp; INSIGHTS</span>
          <h1>Analytics &amp; Reports</h1>
        </div>
      </section>

      <section className="kpi-strip">
        <article className="card kpi-mini">
          <span className="kpi-icon">💰</span>
          <div><strong>{rupees(data.totalRevenue)}</strong><span>Net Sales</span></div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">🧾</span>
          <div><strong>{rupees(data.avgOrderValue)}</strong><span>Avg Order Value</span></div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">🏷</span>
          <div><strong>{rupees(data.totalDiscounts)}</strong><span>Coupon Discounts</span></div>
        </article>
        <article className="card kpi-mini">
          <span className="kpi-icon">★</span>
          <div><strong>{data.avgRating} / 5</strong><span>Avg Review Score</span></div>
        </article>
      </section>

      <div className="checkout-grid">
        <section className="card">
          <h2>Order Pipeline Breakdown</h2>
          <div className="bar-chart">
            {Object.entries(data.statusBreakdown || {}).map(([label, count]) => (
              <div className="bar-row" key={label}>
                <div className="row"><span>{label}</span><strong>{count}</strong></div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.round((count / maxStatus) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Top Selling Pizzas</h2>
          {data.topPizzas.length === 0 ? (
            <p className="empty">Complete an order to populate pizza sales charts.</p>
          ) : (
            <div className="bar-chart">
              {data.topPizzas.map((p) => (
                <div className="bar-row" key={p.name}>
                  <div className="row"><span>{p.name}</span><strong>{p.count} sold ({rupees(p.revenue)})</strong></div>
                  <div className="bar-track">
                    <div className="bar-fill accent" style={{ width: `${Math.round((p.count / maxPizza) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
