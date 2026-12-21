const Coupon = require('../models/Coupon');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');
const mongoose = require('mongoose');

function computeDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive) return { valid: false, reason: 'This coupon is inactive.' };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, reason: 'This coupon has expired.' };
  }
  if (subtotal < (coupon.minOrder || 0)) {
    return { valid: false, reason: `Minimum order of ₹${coupon.minOrder} required for ${coupon.code}.` };
  }
  const raw = Math.round((subtotal * coupon.discountPercent) / 100);
  const discount = coupon.maxDiscount > 0 ? Math.min(raw, coupon.maxDiscount) : raw;
  return { valid: true, discount };
}

exports.computeDiscount = computeDiscount;

exports.getPublicOffers = asyncHandler(async (req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  }).sort({ discountPercent: -1 });
  ok(res, coupons);
});

exports.validateCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Math.max(0, Number(req.body.subtotal) || 0);
  if (!code) throw new ApiError(400, 'Enter a coupon code.');

  const coupon = await Coupon.findOne({ code });
  if (!coupon) throw new ApiError(404, 'Coupon code not found.');

  const check = computeDiscount(coupon, subtotal);
  if (!check.valid) throw new ApiError(400, check.reason);

  ok(res, {
    code: coupon.code,
    discountPercent: coupon.discountPercent,
    discountAmount: check.discount,
    title: coupon.title,
  }, `${coupon.code} applied! You save ₹${check.discount}.`);
});

// Admin Coupon CRUD
exports.adminList = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  ok(res, coupons);
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const { code, title, description = '', discountPercent, minOrder = 0, maxDiscount = 500, isActive = true } = req.body;
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 3) throw new ApiError(400, 'Coupon code must be at least 3 characters.');
  if (!title || title.trim().length < 2) throw new ApiError(400, 'Coupon title is required.');
  const pct = Number(discountPercent);
  if (!Number.isFinite(pct) || pct < 1 || pct > 90) throw new ApiError(400, 'Discount percent must be between 1 and 90.');

  const coupon = await Coupon.create({
    code: cleanCode,
    title: title.trim(),
    description: String(description).trim(),
    discountPercent: pct,
    minOrder: Math.max(0, Number(minOrder) || 0),
    maxDiscount: Math.max(0, Number(maxDiscount) || 0),
    isActive: Boolean(isActive),
  });
  ok(res, coupon, 'Coupon created.', 201);
});

exports.toggleCoupon = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid coupon id.');
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  ok(res, coupon, `Coupon ${coupon.isActive ? 'activated' : 'paused'}.`);
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid coupon id.');
  const deleted = await Coupon.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Coupon not found.');
  ok(res, null, 'Coupon deleted.');
});
