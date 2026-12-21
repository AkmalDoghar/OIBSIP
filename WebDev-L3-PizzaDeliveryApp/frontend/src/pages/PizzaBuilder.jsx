import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, rupees } from '../services/api';
import { saveSelection } from '../services/razorpay';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

const STEPS = [
  { key: 'bases', field: 'baseId', title: 'Pick a base', multi: false },
  { key: 'sauces', field: 'sauceId', title: 'Pick a sauce', multi: false },
  { key: 'cheeses', field: 'cheeseId', title: 'Pick a cheese', multi: false },
  { key: 'vegetables', field: 'vegetableIds', title: 'Pick your vegetables', multi: true },
];

export default function PizzaBuilder() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [options, setOptions] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [customName, setCustomName] = useState('Custom Artisan Pizza');
  const [sel, setSel] = useState({ baseId: '', sauceId: '', cheeseId: '', vegetableIds: [] });

  useEffect(() => {
    api.get('/pizzas/options').then((r) => setOptions(r.data.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const total = useMemo(() => {
    if (!options) return 0;
    const price = (list, id) => list.find((i) => i._id === id)?.price || 0;
    return (
      price(options.bases, sel.baseId) +
      price(options.sauces, sel.sauceId) +
      price(options.cheeses, sel.cheeseId) +
      sel.vegetableIds.reduce((s, id) => s + price(options.vegetables, id), 0)
    );
  }, [options, sel]);

  if (error) return <div className="alert error" role="alert">{error}</div>;
  if (!options) return <Spinner label="Loading ingredients" />;

  const s = STEPS[step];
  const items = options[s.key];
  const isSelected = (id) => (s.multi ? sel.vegetableIds.includes(id) : sel[s.field] === id);
  const toggle = (id) => {
    if (s.multi) {
      const has = sel.vegetableIds.includes(id);
      setSel({ ...sel, vegetableIds: has ? sel.vegetableIds.filter((v) => v !== id) : [...sel.vegetableIds, id] });
    } else {
      setSel({ ...sel, [s.field]: id });
    }
  };
  const canNext = s.multi ? true : Boolean(sel[s.field]);
  const last = step === STEPS.length - 1;

  const findItem = (list, id) => list.find((i) => i._id === id);

  const pushToCart = (redirectTo = '/cart') => {
    const base = findItem(options.bases, sel.baseId);
    const sauce = findItem(options.sauces, sel.sauceId);
    const cheese = findItem(options.cheeses, sel.cheeseId);
    const vegs = sel.vegetableIds.map((id) => findItem(options.vegetables, id)).filter(Boolean);

    addToCart({
      name: customName.trim() || 'Custom Artisan Pizza',
      baseId: base._id,
      baseName: base.name,
      sauceId: sauce._id,
      sauceName: sauce.name,
      cheeseId: cheese._id,
      cheeseName: cheese.name,
      vegetableIds: vegs.map((v) => v._id),
      vegetableNames: vegs.map((v) => v.name),
      unitPrice: total,
      quantity: 1,
    });

    if (redirectTo === '/summary' && !user) {
      saveSelection(sel);
      navigate('/login', { state: { from: { pathname: '/summary' } } });
      return;
    }
    navigate(redirectTo);
  };

  const next = () => {
    if (!last) return setStep(step + 1);
    pushToCart('/cart');
  };

  return (
    <div className="page-stack">
      <ol className="steps" aria-label="Progress">
        {STEPS.map((st, i) => (
          <li key={st.key} className={i === step ? 'current' : i < step ? 'done' : ''}>
            <span className="dot">{i < step ? '✓' : i + 1}</span>
            <span>{st.key === 'vegetables' ? 'Vegetables' : st.key.slice(0, -1).replace(/^./, (c) => c.toUpperCase())}</span>
          </li>
        ))}
      </ol>

      <div className="page-head">
        <div>
          <h1>{s.title}</h1>
          <p className="muted">{s.multi ? 'Choose as many as you like, or none.' : 'Choose one.'}</p>
        </div>
        {last && (
          <div className="builder-name-box">
            <label htmlFor="customPizzaName" className="small muted">Name your creation</label>
            <input
              id="customPizzaName"
              type="text"
              value={customName}
              maxLength={40}
              onChange={(e) => setCustomName(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="grid options">
        {items.map((i) => (
          <button
            type="button"
            key={i._id}
            className={`option ${isSelected(i._id) ? 'selected' : ''}`}
            disabled={!i.inStock}
            aria-pressed={isSelected(i._id)}
            onClick={() => toggle(i._id)}
          >
            <span>{i.name}</span>
            <span className="muted">{i.inStock ? `+${rupees(i.price)}` : 'Out of stock'}</span>
          </button>
        ))}
      </div>

      <div className="builder-bar">
        <strong>Total so far: {rupees(total)}</strong>
        <div className="builder-actions">
          {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
          {last ? (
            <>
              <button type="button" className="btn btn-small" onClick={() => pushToCart('/cart')}>Add to Cart</button>
              <button type="button" className="btn" onClick={() => pushToCart('/summary')}>Buy Now</button>
            </>
          ) : (
            <button type="button" className="btn" disabled={!canNext} onClick={next}>Next</button>
          )}
        </div>
      </div>
    </div>
  );
}
