import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const PUBLIC_PAGES = {
  '/': {
    title: 'Ovenly Pizza | Fresh Artisan Pizza Delivery',
    description: 'Order freshly baked artisan pizzas online from Ovenly Pizza. Explore signature pizzas, build your own, and find current offers.',
  },
  '/order': {
    title: 'Artisan Pizza Menu | Ovenly Pizza',
    description: "Explore Ovenly Pizza's artisan menu, compare freshly prepared pizzas, and order your favourites online.",
  },
  '/offers': {
    title: 'Pizza Deals & Offers | Ovenly Pizza',
    description: 'Browse current pizza deals and offers from Ovenly Pizza, then order your favourites online.',
  },
  '/build': {
    title: 'Build Your Own Pizza Online | Ovenly Pizza',
    description: 'Create a custom pizza with your choice of crust, sauce, cheese, and toppings at Ovenly Pizza.',
  },
  '/contact': {
    title: 'Contact Ovenly Pizza',
    description: 'Contact Ovenly Pizza for order support, questions, or feedback.',
  },
};

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export default function SeoMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = PUBLIC_PAGES[pathname];
    const title = page?.title || 'Ovenly Pizza | Online Ordering';
    const description = page?.description || 'Order artisan pizzas online from Ovenly Pizza.';
    const canonicalUrl = new URL(pathname, window.location.origin).href;
    const imageUrl = new URL('/images/hero-pizza.jpg', window.location.origin).href;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', page ? 'index, follow' : 'noindex, follow');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', imageUrl);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', imageUrl);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (page) {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', canonicalUrl);
    } else {
      canonical?.remove();
    }
  }, [pathname]);

  return null;
}
