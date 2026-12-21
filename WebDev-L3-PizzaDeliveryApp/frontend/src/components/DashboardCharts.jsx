import { useState } from 'react';
import { rupees } from '../services/api';

/**
 * Interactive 7-day sales area + bar SVG chart backed strictly by MongoDB daily order data.
 */
export function SalesChart({ dailySales = [] }) {
  const safeDays = dailySales.length
    ? dailySales
    : [{ dateKey: 'today', label: 'Today', fullDate: 'Today', orders: 0, revenue: 0 }];

  const [activeIdx, setActiveIdx] = useState(safeDays.length - 1);
  const active = safeDays[activeIdx] || safeDays[safeDays.length - 1];

  const total7dRevenue = safeDays.reduce((s, d) => s + (d.revenue || 0), 0);
  const total7dOrders = safeDays.reduce((s, d) => s + (d.orders || 0), 0);
  const maxRev = Math.max(100, ...safeDays.map((d) => d.revenue || 0));

  const W = 460;
  const H = 180;
  const padX = 28;
  const padTop = 22;
  const padBot = 28;
  const innerW = W - padX * 2;
  const innerH = H - padTop - padBot;

  const points = safeDays.map((d, idx) => {
    const x = safeDays.length === 1 ? W / 2 : padX + (idx / (safeDays.length - 1)) * innerW;
    const ratio = (d.revenue || 0) / maxRev;
    const y = padTop + innerH - ratio * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  return (
    <section className="card chart-card">
      <div className="chart-head">
        <div>
          <span className="section-kicker">LIVE 7-DAY REVENUE</span>
          <h2>Sales Chart</h2>
        </div>
        <div className="chart-summary-pill">
          <strong>{rupees(total7dRevenue)}</strong>
          <span>{total7dOrders} paid orders</span>
        </div>
      </div>

      <div className="chart-active-readout">
        <span>{active.fullDate} ({active.label})</span>
        <strong>{rupees(active.revenue)} &bull; {active.orders} {active.orders === 1 ? 'order' : 'orders'}</strong>
      </div>

      <div className="svg-chart-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="sales-svg" role="img" aria-label="7-day sales revenue chart">
          <defs>
            <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--ember)" stopOpacity="0.42" />
              <stop offset="100%" stopColor="var(--ember)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal guidelines */}
          {[0, 0.5, 1].map((frac) => {
            const gy = padTop + innerH - frac * innerH;
            return (
              <line
                key={frac}
                x1={padX}
                y1={gy}
                x2={W - padX}
                y2={gy}
                stroke="var(--line)"
                strokeDasharray={frac === 0 ? undefined : '4 4'}
                strokeWidth="1"
              />
            );
          })}

          {/* Soft vertical revenue bars behind the curve */}
          {points.map((pt, idx) => {
            const barH = Math.max(4, padTop + innerH - pt.y);
            const isSel = idx === activeIdx;
            return (
              <rect
                key={pt.dateKey + '-bar'}
                x={pt.x - 10}
                y={padTop + innerH - barH}
                width="20"
                height={barH}
                rx="6"
                fill={isSel ? 'var(--gold)' : 'var(--ember)'}
                opacity={isSel ? '0.28' : '0.12'}
              />
            );
          })}

          <path d={areaPath} fill="url(#salesAreaGrad)" />
          <path d={linePath} fill="none" stroke="var(--ember)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {points.map((pt, idx) => {
            const isSel = idx === activeIdx;
            return (
              <g
                key={pt.dateKey}
                className="chart-node"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSel ? 6.5 : 4.5}
                  fill={isSel ? 'var(--gold)' : 'var(--bg-card)'}
                  stroke="var(--ember)"
                  strokeWidth="2.5"
                />
                <text
                  x={pt.x}
                  y={H - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isSel ? '700' : '500'}
                  fill={isSel ? 'var(--ink)' : 'var(--muted)'}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

const STATUS_META = [
  { key: 'Order Received', label: 'Received', color: '#FFB703' },
  { key: 'In Kitchen', label: 'In Kitchen', color: '#FF5733' },
  { key: 'Sent to Delivery', label: 'Out for Delivery', color: '#2EC4B6' },
];

/**
 * Interactive SVG Donut / Ring Chart for live MongoDB Order Status breakdown.
 */
export function OrderStatusChart({ statusBreakdown = {} }) {
  const counts = STATUS_META.map((s) => ({
    ...s,
    value: statusBreakdown[s.key] || 0,
  }));

  const total = counts.reduce((sum, item) => sum + item.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = counts.map((item) => {
    const pct = total > 0 ? item.value / total : 0;
    const dash = pct * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += dash;
    return { ...item, pct: Math.round(pct * 100), dash, offset };
  });

  return (
    <section className="card chart-card">
      <div className="chart-head">
        <div>
          <span className="section-kicker">LIVE PIPELINE</span>
          <h2>Order Status Chart</h2>
        </div>
        <span className="crust-badge">{total} total</span>
      </div>

      <div className="donut-layout">
        <div className="donut-wrap">
          <svg viewBox="0 0 150 150" className="donut-svg" role="img" aria-label="Order status donut chart">
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="var(--bg-input)"
              strokeWidth="16"
            />
            {total > 0 &&
              segments.map((seg) =>
                seg.dash > 0 ? (
                  <circle
                    key={seg.key}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeDasharray={`${seg.dash} ${circumference}`}
                    strokeDashoffset={-seg.offset}
                    transform="rotate(-90 75 75)"
                  />
                ) : null
              )}
          </svg>
          <div className="donut-center">
            <strong>{total}</strong>
            <span>Orders</span>
          </div>
        </div>

        <ul className="donut-legend">
          {segments.map((seg) => (
            <li key={seg.key}>
              <span className="legend-dot" style={{ background: seg.color }} />
              <div className="legend-copy">
                <strong>{seg.label}</strong>
                <span>{seg.value} orders ({seg.pct}%)</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
