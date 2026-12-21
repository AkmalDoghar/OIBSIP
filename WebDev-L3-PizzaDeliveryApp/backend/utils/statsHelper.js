const Order = require('../models/Order');
const User = require('../models/User');
const Pizza = require('../models/Pizza');
const Inventory = require('../models/Inventory');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const Setting = require('../models/Setting');
const ContactMessage = require('../models/ContactMessage');

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toLocalDateKey(input) {
  const d = new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Builds the last `days` calendar buckets in local server date order so daily
 * sales charts always plot a continuous window from MongoDB paid orders.
 */
function buildDailyBuckets(days = 7) {
  const buckets = [];
  const map = new Map();
  const now = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const bucket = {
      dateKey: key,
      label: DAY_NAMES[d.getDay()],
      fullDate: `${d.getDate()} ${d.toLocaleString('en-US', { month: 'short' })}`,
      orders: 0,
      revenue: 0,
    };
    buckets.push(bucket);
    map.set(key, bucket);
  }

  return { buckets, map };
}

/**
 * Computes real-time sales, order status, rating, and top-selling pizza metrics
 * directly from MongoDB collections without hardcoded placeholders.
 */
async function computeStoreMetrics({ includePrivate = false } = {}) {
  const [paidOrders, pizzas, reviews, setting, customerCount] = await Promise.all([
    Order.find({ paymentStatus: 'Paid' }).select('totalPrice discountAmount status cartItems createdAt'),
    Pizza.find().select('name category image isFeatured'),
    Review.find().select('rating'),
    Setting.findOne({ key: 'global' }).select('avgDeliveryMinutes storeName'),
    User.countDocuments({ role: 'user' }),
  ]);

  const pizzaLookup = new Map(pizzas.map((p) => [p.name.toLowerCase(), p]));
  const statusBreakdown = { 'Order Received': 0, 'In Kitchen': 0, 'Sent to Delivery': 0 };
  const pizzaSales = new Map();
  const { buckets: dailySales, map: dayMap } = buildDailyBuckets(7);

  let totalRevenue = 0;
  let totalDiscounts = 0;

  for (const o of paidOrders) {
    totalRevenue += o.totalPrice || 0;
    totalDiscounts += o.discountAmount || 0;

    if (statusBreakdown[o.status] !== undefined) {
      statusBreakdown[o.status] += 1;
    }

    if (o.createdAt) {
      const key = toLocalDateKey(o.createdAt);
      const dayBucket = dayMap.get(key);
      if (dayBucket) {
        dayBucket.orders += 1;
        dayBucket.revenue += o.totalPrice || 0;
      }
    }

    const lines =
      Array.isArray(o.cartItems) && o.cartItems.length > 0
        ? o.cartItems
        : [{ name: 'Custom Artisan Pizza', quantity: 1, unitPrice: o.totalPrice || 0 }];

    for (const line of lines) {
      const itemName = line.name || 'Custom Artisan Pizza';
      const qty = line.quantity || 1;
      const lineRev = (line.unitPrice || 0) * qty;
      const match = pizzaLookup.get(itemName.toLowerCase());
      const cur = pizzaSales.get(itemName) || {
        _id: match?._id || itemName,
        name: itemName,
        category: match?.category || 'Custom Build',
        image: match?.image || '/images/hero-pizza.jpg',
        count: 0,
        revenue: 0,
      };
      cur.count += qty;
      cur.revenue += lineRev;
      pizzaSales.set(itemName, cur);
    }
  }

  const topPizzas = [...pizzaSales.values()].sort((a, b) => b.count - a.count || b.revenue - a.revenue).slice(0, 6);
  const reviewCount = reviews.length;
  const avgRating = reviewCount
    ? Number((reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviewCount).toFixed(1))
    : 0;
  const avgDeliveryMinutes = setting?.avgDeliveryMinutes || 30;
  const avgOrderValue = paidOrders.length ? Math.round(totalRevenue / paidOrders.length) : 0;
  const pendingKitchen = paidOrders.filter((o) => o.status !== 'Sent to Delivery').length;

  const publicMetrics = {
    totalOrders: paidOrders.length,
    customerCount,
    pizzaCount: pizzas.length,
    avgRating,
    reviewCount,
    avgDeliveryMinutes,
    statusBreakdown,
    topPizzas: topPizzas.map(({ _id, name, category, image, count }) => ({
      _id,
      name,
      category,
      image,
      count,
    })),
  };

  if (!includePrivate) return publicMetrics;

  const [inventoryItems, activeCoupons, recentOrders, unreadMessages] = await Promise.all([
    Inventory.find().sort({ quantity: 1 }),
    Coupon.countDocuments({ isActive: true }),
    Order.find({ paymentStatus: 'Paid' })
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(7),
    ContactMessage.countDocuments({ status: 'Unread' }),
  ]);

  const lowStockItems = inventoryItems.filter((i) => i.quantity <= i.threshold);

  return {
    ...publicMetrics,
    totalRevenue,
    totalDiscounts,
    avgOrderValue,
    pendingKitchen,
    lowStockCount: lowStockItems.length,
    activeCoupons,
    unreadMessages,
    dailySales,
    topPizzas,
    lowStockItems,
    recentOrders,
  };
}

module.exports = { computeStoreMetrics };
