let loading;

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => {
        loading = null;
        reject(new Error('Could not load Razorpay. Check your internet connection.'));
      };
      document.body.appendChild(s);
    });
  }
  return loading;
}

// The pizza chosen in the builder survives a page refresh
const KEY = 'ovenly_selection';
export const saveSelection = (sel) => sessionStorage.setItem(KEY, JSON.stringify(sel));
export const loadSelection = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
};
export const clearSelection = () => sessionStorage.removeItem(KEY);
