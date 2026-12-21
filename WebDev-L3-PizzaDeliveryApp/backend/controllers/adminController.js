const Order = require('../models/Order');
const User = require('../models/User');
const Setting = require('../models/Setting');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');
const { computeStoreMetrics } = require('../utils/statsHelper');

exports.getStoreStats = asyncHandler(async (req, res) => {
  const stats = await computeStoreMetrics({ includePrivate: false });
  ok(res, stats);
});

exports.getOverview = asyncHandler(async (req, res) => {
  const metrics = await computeStoreMetrics({ includePrivate: true });

  ok(res, {
    kpis: {
      totalRevenue: metrics.totalRevenue,
      totalOrders: metrics.totalOrders,
      pendingKitchen: metrics.pendingKitchen,
      customerCount: metrics.customerCount,
      pizzaCount: metrics.pizzaCount,
      lowStockCount: metrics.lowStockCount,
      activeCoupons: metrics.activeCoupons,
      unreadMessages: metrics.unreadMessages,
      avgOrderValue: metrics.avgOrderValue,
      avgRating: metrics.avgRating,
      reviewCount: metrics.reviewCount,
      avgDeliveryMinutes: metrics.avgDeliveryMinutes,
    },
    dailySales: metrics.dailySales,
    statusBreakdown: metrics.statusBreakdown,
    topPizzas: metrics.topPizzas,
    lowStockItems: metrics.lowStockItems,
    recentOrders: metrics.recentOrders,
  });
});

exports.getCustomers = asyncHandler(async (req, res) => {
  const [users, paidOrders] = await Promise.all([
    User.find({ role: 'user' }).select('name email isVerified createdAt').sort({ createdAt: -1 }),
    Order.find({ paymentStatus: 'Paid' }).select('user totalPrice createdAt'),
  ]);

  const statsMap = new Map();
  for (const o of paidOrders) {
    const uid = String(o.user);
    const cur = statsMap.get(uid) || { orders: 0, spent: 0, lastOrderAt: null };
    cur.orders += 1;
    cur.spent += o.totalPrice || 0;
    if (!cur.lastOrderAt || o.createdAt > cur.lastOrderAt) cur.lastOrderAt = o.createdAt;
    statsMap.set(uid, cur);
  }

  const data = users.map((u) => {
    const st = statsMap.get(String(u._id)) || { orders: 0, spent: 0, lastOrderAt: null };
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      isVerified: u.isVerified,
      createdAt: u.createdAt,
      orderCount: st.orders,
      totalSpent: st.spent,
      lastOrderAt: st.lastOrderAt,
    };
  });

  ok(res, data);
});

exports.getAnalytics = asyncHandler(async (req, res) => {
  const metrics = await computeStoreMetrics({ includePrivate: true });

  ok(res, {
    totalRevenue: metrics.totalRevenue,
    totalDiscounts: metrics.totalDiscounts,
    totalOrders: metrics.totalOrders,
    avgOrderValue: metrics.avgOrderValue,
    avgRating: metrics.avgRating,
    reviewCount: metrics.reviewCount,
    statusBreakdown: metrics.statusBreakdown,
    dailySales: metrics.dailySales,
    topPizzas: metrics.topPizzas,
    lowStock: metrics.lowStockItems,
  });
});

exports.getSettings = asyncHandler(async (req, res) => {
  let setting = await Setting.findOne({ key: 'global' });
  if (!setting) {
    setting = await Setting.create({ key: 'global', stockThreshold: Number(process.env.STOCK_THRESHOLD) || 20 });
  }
  ok(res, setting);
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const { storeName, supportEmail, supportPhone, storeAddress, avgDeliveryMinutes, stockThreshold } = req.body;
  const update = {};
  if (storeName !== undefined) update.storeName = String(storeName).trim();
  if (supportEmail !== undefined) update.supportEmail = String(supportEmail).trim();
  if (supportPhone !== undefined) update.supportPhone = String(supportPhone).trim();
  if (storeAddress !== undefined) update.storeAddress = String(storeAddress).trim();
  if (avgDeliveryMinutes !== undefined) {
    const m = Number(avgDeliveryMinutes);
    if (!Number.isFinite(m) || m < 10 || m > 120) throw new ApiError(400, 'Delivery ETA must be 10–120 mins.');
    update.avgDeliveryMinutes = Math.round(m);
  }
  if (stockThreshold !== undefined) {
    const t = Number(stockThreshold);
    if (!Number.isFinite(t) || t < 1 || t > 500) throw new ApiError(400, 'Stock threshold must be 1–500.');
    update.stockThreshold = Math.round(t);
  }

  const setting = await Setting.findOneAndUpdate(
    { key: 'global' },
    { $set: update },
    { new: true, upsert: true, runValidators: true }
  );
  ok(res, setting, 'Settings saved.');
});
