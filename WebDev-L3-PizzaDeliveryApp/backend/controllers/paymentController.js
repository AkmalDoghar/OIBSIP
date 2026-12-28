const crypto = require('crypto');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const Inventory = require('../models/Inventory');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');

const isProductionRuntime = () => Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';

const isTestCheckoutAllowed = () => !isProductionRuntime() || process.env.ALLOW_TEST_CHECKOUT === 'true';

const isRealRazorpayConfigured = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) return false;
  if (RAZORPAY_KEY_ID.includes('xxxx') || RAZORPAY_KEY_SECRET.includes('xxxx')) return false;
  return true;
};

const getSigningSecret = () =>
  isRealRazorpayConfigured() ? process.env.RAZORPAY_KEY_SECRET : process.env.JWT_SECRET;

const signPayment = (razorpayOrderId, razorpayPaymentId) =>
  crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

const loadOwnOrder = async (id, userId) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid order id.');
  const order = await Order.findOne({ _id: id, user: userId });
  if (!order) throw new ApiError(404, 'Order not found.');
  return order;
};

exports.createPaymentOrder = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.body.orderId, req.user._id);
  if (order.paymentStatus === 'Paid') throw new ApiError(400, 'This order is already paid.');
  if (!isRealRazorpayConfigured() && !isTestCheckoutAllowed()) {
    throw new ApiError(503, 'Razorpay is not configured. Set valid Razorpay credentials or ALLOW_TEST_CHECKOUT=true before accepting payments.');
  }

  if (isRealRazorpayConfigured()) {
    const rzp = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const rzpOrder = await rzp.orders.create({
      amount: Math.round(order.totalPrice * 100),
      currency: 'INR',
      receipt: String(order._id),
    });
    order.paymentMethod = 'razorpay';
    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    return ok(res, {
      mode: 'razorpay',
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
    });
  }

  // The fake checkout is retained for local development only.
  const sandboxOrderId = `order_sandbox_${crypto.randomBytes(8).toString('hex')}`;
  const sandboxPaymentId = `pay_sandbox_${crypto.randomBytes(8).toString('hex')}`;
  const sandboxSignature = signPayment(sandboxOrderId, sandboxPaymentId);

  order.paymentMethod = 'sandbox';
  order.razorpayOrderId = sandboxOrderId;
  await order.save();

  ok(res, {
    mode: 'sandbox',
    razorpayOrderId: sandboxOrderId,
    sandboxPaymentId,
    sandboxSignature,
    amount: Math.round(order.totalPrice * 100),
    currency: 'INR',
  });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Missing payment details.');
  }

  const order = await loadOwnOrder(orderId, req.user._id);
  if (!isRealRazorpayConfigured() && !isTestCheckoutAllowed()) {
    throw new ApiError(503, 'Razorpay is not configured. Set valid Razorpay credentials or ALLOW_TEST_CHECKOUT=true before verifying payments.');
  }
  if (order.paymentStatus === 'Paid') return ok(res, order, 'Payment already confirmed.');
  if (order.paymentMethod === 'sandbox' && !isTestCheckoutAllowed()) {
    throw new ApiError(400, 'Sandbox payments are disabled in production unless ALLOW_TEST_CHECKOUT=true is set.');
  }
  if (order.razorpayOrderId !== razorpay_order_id) {
    throw new ApiError(400, 'Payment does not match this order.');
  }

  const expected = signPayment(razorpay_order_id, razorpay_payment_id);
  const a = Buffer.from(expected);
  const b = Buffer.from(String(razorpay_signature));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    await Order.updateOne({ _id: order._id, paymentStatus: 'Pending' }, { paymentStatus: 'Failed' });
    throw new ApiError(400, 'Payment verification failed.');
  }

  // Aggregate total required quantity per ingredient so we decrement atomically with rollback protection.
  const lines = Array.isArray(order.cartItems) && order.cartItems.length > 0
    ? order.cartItems
    : [{ quantity: 1, ...order.items }];

  const requiredById = new Map();
  for (const line of lines) {
    const qty = Math.max(1, line.quantity || 1);
    const ids = [
      line.base?.inventory,
      line.sauce?.inventory,
      line.cheese?.inventory,
      ...(line.vegetables || []).map((v) => v?.inventory),
    ].filter(Boolean);
    for (const id of ids) {
      const key = String(id);
      requiredById.set(key, (requiredById.get(key) || 0) + qty);
    }
  }

  const decremented = [];
  for (const [id, qty] of requiredById.entries()) {
    const updated = await Inventory.findOneAndUpdate(
      { _id: id, quantity: { $gte: qty } },
      { $inc: { quantity: -qty } },
      { new: true }
    );
    if (!updated) {
      for (const prev of decremented) {
        await Inventory.updateOne({ _id: prev.id }, { $inc: { quantity: prev.qty } });
      }
      await Order.updateOne({ _id: order._id, paymentStatus: { $ne: 'Paid' } }, { paymentStatus: 'Failed' });
      throw new ApiError(409, 'One or more ingredients ran out of stock before payment completed.');
    }
    decremented.push({ id, qty });
  }

  const paid = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: 'Paid' } },
    { paymentStatus: 'Paid', razorpayPaymentId: razorpay_payment_id },
    { new: true }
  );

  if (!paid) {
    for (const prev of decremented) {
      await Inventory.updateOne({ _id: prev.id }, { $inc: { quantity: prev.qty } });
    }
  }

  ok(res, paid || order, 'Payment successful. Your order is confirmed.');
});

exports.failPayment = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.body.orderId, req.user._id);
  if (order.paymentStatus === 'Paid') {
    throw new ApiError(400, 'This order is already paid.');
  }
  order.paymentStatus = 'Failed';
  await order.save();
  ok(res, order, 'Test payment marked as failed. You can retry checkout anytime.');
});
