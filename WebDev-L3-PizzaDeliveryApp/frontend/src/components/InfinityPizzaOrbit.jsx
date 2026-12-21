const FALLBACK_PETALS = [
  { name: 'Margherita', image: '/images/pizza-margherita.jpg' },
  { name: 'Farmhouse', image: '/images/pizza-farmhouse.jpg' },
  { name: 'Fire Garden', image: '/images/pizza-fire-garden.jpg' },
  { name: 'Pesto Fresh', image: '/images/pizza-pesto.jpg' },
  { name: 'Supreme', image: '/images/pizza-supreme.jpg' },
  { name: 'Wood-Fired Classic', image: '/images/hero-pizza.jpg' },
];

/**
 * Non-interactive, continuous infinite rotating 6-petal flower pizza showcase.
 */
export default function InfinityPizzaOrbit({ pizzas = [] }) {
  const source = Array.isArray(pizzas) ? pizzas : [];
  const petals = FALLBACK_PETALS.map((fallback, idx) => ({
    name: source[idx]?.name || fallback.name,
    image: source[idx]?.image || fallback.image,
  }));

  return (
    <div className="infinity-orbit-stage" aria-hidden="true">
      {/* 6-Petal luminous flower mandala backdrop */}
      <div className="orbit-flower-aura">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <span key={n} className="flower-petal-glow" style={{ '--petal': n }} />
        ))}
      </div>

      {/* Counter-rotating dual infinity rings */}
      <div className="orbit-ring-track" />
      <div className="orbit-ring-inner" />

      {/* Rotating 6-pizza symmetric flower orbit */}
      <div className="orbit-ring-spinner">
        {petals.map((item, idx) => (
          <div key={item.name + idx} className="orbit-petal-slot" style={{ '--slot': idx }}>
            <div className="orbit-petal-card">
              <img src={item.image} alt="" loading="lazy" draggable="false" />
            </div>
          </div>
        ))}
      </div>

      {/* Large center wood-fired centerpiece */}
      <div className="orbit-center-bloom">
        <img src="/images/hero-pizza.jpg" alt="" draggable="false" />
      </div>
    </div>
  );
}
