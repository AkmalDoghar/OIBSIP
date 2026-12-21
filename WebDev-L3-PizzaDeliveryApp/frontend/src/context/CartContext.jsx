import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const CART_KEY = 'ovenly_cart_v1';
const COUPON_KEY = 'ovenly_coupon_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    const parsed = loadJson(CART_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });
  const [appliedCoupon, setAppliedCoupon] = useState(() => loadJson(COUPON_KEY, null));
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  useEffect(() => {
    try {
      if (appliedCoupon) localStorage.setItem(COUPON_KEY, JSON.stringify(appliedCoupon));
      else localStorage.removeItem(COUPON_KEY);
    } catch {}
  }, [appliedCoupon]);

  const showToast = useCallback((pizzaName) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ name: pizzaName, key: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const makeSignature = (entry) =>
    [
      entry.pizzaId || 'custom',
      entry.baseId,
      entry.sauceId,
      entry.cheeseId,
      [...(entry.vegetableIds || [])].sort().join(','),
    ].join('|');

  const addToCart = useCallback((pizzaEntry) => {
    const signature = makeSignature(pizzaEntry);
    const qtyToAdd = Math.max(1, Number(pizzaEntry.quantity) || 1);
    const name = pizzaEntry.name || 'Custom Artisan Pizza';

    setItems((prev) => {
      const existingIdx = prev.findIndex((item) => item.signature === signature);
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: Math.min(20, item.quantity + qtyToAdd) } : item
        );
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          pizzaId: pizzaEntry.pizzaId || null,
          signature,
          name,
          image: pizzaEntry.image || '/images/pizza-margherita.jpg',
          baseId: pizzaEntry.baseId,
          baseName: pizzaEntry.baseName || 'Base',
          sauceId: pizzaEntry.sauceId,
          sauceName: pizzaEntry.sauceName || 'Sauce',
          cheeseId: pizzaEntry.cheeseId,
          cheeseName: pizzaEntry.cheeseName || 'Cheese',
          vegetableIds: pizzaEntry.vegetableIds || [],
          vegetableNames: pizzaEntry.vegetableNames || [],
          unitPrice: Number(pizzaEntry.unitPrice) || 0,
          quantity: qtyToAdd,
        },
      ];
    });

    showToast(name);
  }, [showToast]);

  const updateQuantity = useCallback((itemId, delta) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === itemId ? { ...item, quantity: Math.min(20, item.quantity + delta) } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);
  const cartSubtotal = useMemo(() => items.reduce((s, i) => s + i.unitPrice * i.quantity, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        setAppliedCoupon,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}

      {toast && (
        <div className="cart-toast" role="status" aria-live="polite" key={toast.key}>
          <span className="toast-check" aria-hidden="true">✓</span>
          <span className="toast-msg">
            <strong>{toast.name}</strong> added to cart
          </span>
          <Link to="/cart" className="toast-link" onClick={() => setToast(null)}>
            View Cart →
          </Link>
        </div>
      )}
    </CartContext.Provider>
  );
}
