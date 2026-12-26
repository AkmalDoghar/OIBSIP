const mongoose = require('mongoose');
const Inventory = require('../models/Inventory');
const Pizza = require('../models/Pizza');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const { computeDiscount } = require('./couponController');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const ACTIVE_STATUSES = ['Order Received', 'In Kitchen'];
const snap = (i) => ({ inventory: i._id, name: i.name, price: i.price });
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findOne = async (id, category, requiredQty = 1) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, `Choose a valid ${category}.`);
  const item = await Inventory.findById(id);
  if (!item || item.category !== category) throw new ApiError(400, `Choose a valid ${category}.`);
  if (item.quantity < requiredQty) {
    throw new ApiError(400, `${item.name} only has ${item.quantity} left in stock.`);
  }
  return item;
};

exports.createOrder = asyncHandler(async (req, res) => {
  const { cartItems, baseId, sauceId, cheeseId, vegetableIds = [], deliveryAddress = {}, couponCode = '' } = req.body;

  const rawLines = Array.isArray(cartItems) && cartItems.length > 0
    ? cartItems
    : [{ name: 'Custom Artisan Pizza', quantity: 1, baseId, sauceId, cheeseId, vegetableIds }];

  if (rawLines.length > 20) throw new ApiError(400, 'Maximum 20 pizza lines per order.');

  const builtLines = [];
  const requiredById = new Map();

  for (const line of rawLines) {
    const qty = Math.max(1, Math.min(20, Math.floor(Number(line.quantity) || 1)));
    const vegList = Array.isArray(line.vegetableIds) ? [...new Set(line.vegetableIds.map(String))] : [];

    const base = await findOne(line.baseId, 'base', 1);
    const sauce = await findOne(line.sauceId, 'sauce', 1);
    const cheese = await findOne(line.cheeseId, 'cheese', 1);
    const vegetables = [];
    for (const id of vegList) vegetables.push(await findOne(id, 'vegetable', 1));

    const parts = [base, sauce, cheese, ...vegetables];
    for (const part of parts) {
      const idStr = String(part._id);
      const nextNeed = (requiredById.get(idStr)?.qty || 0) + qty;
      if (part.quantity < nextNeed) {
        throw new ApiError(400, `Not enough ${part.name} in stock (need ${nextNeed}, available ${part.quantity}).`);
      }
      requiredById.set(idStr, { name: part.name, qty: nextNeed });
    }

    let unitPrice = parts.reduce((s, i) => s + i.price, 0);
    if (line.pizzaId && mongoose.isValidObjectId(line.pizzaId)) {
      const menuPizza = await Pizza.findById(line.pizzaId).select('customPrice');
      if (menuPizza && typeof menuPizza.customPrice === 'number' && menuPizza.customPrice > 0) {
        unitPrice = menuPizza.customPrice;
      }
    }
    builtLines.push({
      name: String(line.name || 'Custom Artisan Pizza').trim().slice(0, 80) || 'Custom Artisan Pizza',
      quantity: qty,
      unitPrice,
      base: snap(base),
      sauce: snap(sauce),
      cheese: snap(cheese),
      vegetables: vegetables.map(snap),
    });
  }

  const subtotalPrice = builtLines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  let discountAmount = 0;
  let appliedCode = '';

  const cleanCode = String(couponCode || '').trim().toUpperCase();
  if (cleanCode) {
    const coupon = await Coupon.findOne({ code: cleanCode });
    if (!coupon) throw new ApiError(400, 'Invalid coupon code.');
    const check = computeDiscount(coupon, subtotalPrice);
    if (!check.valid) throw new ApiError(400, check.reason);
    discountAmount = check.discount;
    appliedCode = coupon.code;
  }

  const totalPrice = Math.max(1, subtotalPrice - discountAmount);
  const first = builtLines[0];

  const order = await Order.create({
    user: req.user._id,
    items: {
      base: first.base,
      sauce: first.sauce,
      cheese: first.cheese,
      vegetables: first.vegetables,
    },
    cartItems: builtLines,
    deliveryAddress: {
      street: String(deliveryAddress.street || '').trim().slice(0, 160),
      city: String(deliveryAddress.city || '').trim().slice(0, 80),
      phone: String(deliveryAddress.phone || '').trim().slice(0, 20),
      notes: String(deliveryAddress.notes || '').trim().slice(0, 200),
    },
    subtotalPrice,
    couponCode: appliedCode,
    discountAmount,
    totalPrice,
  });

  ok(res, order, 'Order created. Complete the payment to confirm it.', 201);
});

exports.myOrders = asyncHandler(async (req, res) => {
  const requestedPage = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(50, Math.max(1, requestedLimit));
  const search = typeof req.query.search === 'string'
    ? req.query.search.trim().replace(/^#/, '').slice(0, 80)
    : '';
  const filter = { user: req.user._id, paymentStatus: 'Paid' };

  if (search) {
    const escapedSearch = escapeRegex(search);
    const searchRegex = new RegExp(escapedSearch, 'i');
    const searchTerms = [
      { status: searchRegex },
      { 'cartItems.name': searchRegex },
      { 'items.base.name': searchRegex },
      { 'items.sauce.name': searchRegex },
      { 'items.cheese.name': searchRegex },
    ];

    if (/^[a-f\d]{1,24}$/i.test(search)) {
      searchTerms.push({
        $expr: {
          $regexMatch: {
            input: { $toString: '$_id' },
            regex: escapedSearch,
            options: 'i',
          },
        },
      });
    }

    filter.$or = searchTerms;
  }

  const total = await Order.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, pages);
  const orders = await Order.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    message: 'OK',
    data: orders,
    pagination: {
      page,
      limit,
      total,
      pages,
      hasActiveOrders: orders.some((order) => ACTIVE_STATUSES.includes(order.status)),
    },
  });
});

exports.getOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid order id.');
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found.');
  ok(res, order);
});

// Public live tracking lookup (returns only status/timeline/items summary—never PII)
exports.trackOrderPublic = asyncHandler(async (req, res) => {
  const code = String(req.params.code || '').trim();
  if (!code || code.length < 6) throw new ApiError(400, 'Enter at least the last 6 characters of your Order ID.');

  let order = null;
  if (mongoose.isValidObjectId(code)) {
    order = await Order.findOne({ _id: code, paymentStatus: 'Paid' });
  } else {
    const suffix = code.replace(/^#/, '').toLowerCase();
    const recentPaid = await Order.find({ paymentStatus: 'Paid' }).sort({ createdAt: -1 }).limit(100);
    order = recentPaid.find((o) => String(o._id).toLowerCase().endsWith(suffix));
  }

  if (!order) throw new ApiError(404, 'No confirmed paid order found with that Order ID.');

  const summary = Array.isArray(order.cartItems) && order.cartItems.length > 0
    ? order.cartItems.map((c) => `${c.quantity}× ${c.name}`).join(', ')
    : `${order.items.base.name} · ${order.items.sauce.name} · ${order.items.cheese.name}`;

  ok(res, {
    orderId: order._id,
    shortId: String(order._id).slice(-6),
    status: order.status,
    deliveryDriver: order.deliveryDriver || 'Unassigned',
    estimatedMinutes: order.estimatedMinutes || 30,
    totalPrice: order.totalPrice,
    summary,
    city: order.deliveryAddress?.city || '',
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  });
});

exports.allOrders = asyncHandler(async (req, res) => {
  const includeAll = req.query.includeAll === '1' || req.query.includeAll === 'true';
  const filter = includeAll ? {} : { paymentStatus: 'Paid', adminArchived: { $ne: true } };
  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  ok(res, orders);
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const { status, deliveryDriver, estimatedMinutes } = req.body;
  const update = {};
  if (status !== undefined) {
    if (!STATUSES.includes(status)) throw new ApiError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    update.status = status;
  }
  if (deliveryDriver !== undefined) {
    update.deliveryDriver = String(deliveryDriver).trim().slice(0, 60) || 'Unassigned';
  }
  if (estimatedMinutes !== undefined) {
    const mins = Number(estimatedMinutes);
    if (Number.isFinite(mins) && mins >= 5 && mins <= 180) update.estimatedMinutes = Math.round(mins);
  }
  if (!Object.keys(update).length) throw new ApiError(400, 'Nothing to update.');
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid order id.');

  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, paymentStatus: 'Paid' },
    update,
    { new: true }
  ).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Paid order not found.');
  ok(res, order, 'Order updated.');
});

exports.archiveOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid order id.');
  const existing = await Order.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Order not found.');

  if (existing.paymentStatus === 'Paid' && existing.status !== 'Sent to Delivery') {
    throw new ApiError(400, 'Mark this paid order as "Sent to Delivery" before moving it to history.');
  }

  existing.adminArchived = true;
  existing.archivedAt = new Date();
  await existing.save();
  const populated = await existing.populate('user', 'name email');
  ok(res, populated, 'Order moved to Admin History.');
});

exports.restoreOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid order id.');
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { adminArchived: false, archivedAt: null },
    { new: true }
  ).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Order not found.');
  ok(res, order, 'Order restored to active list.');
});

exports.deleteOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid order id.');
  const existing = await Order.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Order not found.');
  if (!existing.adminArchived && existing.paymentStatus === 'Paid') {
    throw new ApiError(400, 'Move completed paid orders to History first before deleting.');
  }
  await existing.deleteOne();
  ok(res, null, 'Order deleted permanently.');
});
