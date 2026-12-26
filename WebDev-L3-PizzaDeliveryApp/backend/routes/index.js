const crypto = require('crypto');
const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const ensureDatabase = require('../middleware/database');
const { createRateLimiter } = require('../middleware/security');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');
const { checkLowStock } = require('../jobs/stockAlert');
const auth = require('../controllers/authController');
const pizza = require('../controllers/pizzaController');
const order = require('../controllers/orderController');
const pay = require('../controllers/paymentController');
const inv = require('../controllers/inventoryController');
const coupon = require('../controllers/couponController');
const admin = require('../controllers/adminController');
const review = require('../controllers/reviewController');
const contact = require('../controllers/contactController');

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 35,
  message: 'Too many authentication attempts. Please wait a few minutes.',
});

const paymentLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many payment requests. Please wait a moment.',
});

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many contact messages sent. Please try again in a few minutes.',
});

const cachePublic = (seconds) => (req, res, next) => {
  res.set('Cache-Control', `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds * 2}`);
  next();
};

const verifyCronSecret = (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) {
    return next(new ApiError(503, 'Scheduled stock alerts are not configured.'));
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(req.get('authorization') || '');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return next(new ApiError(401, 'Unauthorized.'));
  }
  next();
};

router.post('/cron/stock-alert', verifyCronSecret, ensureDatabase, asyncHandler(async (req, res) => {
  const result = await checkLowStock();
  ok(res, result, result.count ? `Alert sent for ${result.count} item(s).` : 'No items are below their threshold.');
}));

router.use(ensureDatabase);

// Auth
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/verify-email', authLimiter, auth.verifyEmail);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/forgot-password', authLimiter, auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, auth.resetPassword);
router.get('/auth/me', protect, auth.me);
router.post('/admin/login', authLimiter, auth.adminLogin);

// Public Storefront (Menu, Categories, Offers, Order Tracker, Reviews, Live Store Stats)
router.get('/pizzas/options', cachePublic(10), pizza.getOptions);
router.get('/pizzas', cachePublic(10), pizza.getPizzas);
router.get('/categories', cachePublic(60), pizza.getCategories);
router.get('/offers', cachePublic(30), coupon.getPublicOffers);
router.get('/orders/track/:code', order.trackOrderPublic);
router.get('/reviews', cachePublic(60), review.getPublicReviews);
router.get('/store/stats', cachePublic(30), admin.getStoreStats);
router.get('/store/info', cachePublic(60), contact.getStoreInfo);
router.post('/contact', contactLimiter, contact.submitContact);

// Customer Protected
router.post('/coupons/validate', protect, coupon.validateCoupon);
router.post('/orders', protect, order.createOrder);
router.get('/orders/my', protect, order.myOrders);
router.get('/orders/:id', protect, order.getOrder);
router.post('/reviews', protect, review.createReview);

// Payment
router.post('/payment/create-order', protect, paymentLimiter, pay.createPaymentOrder);
router.post('/payment/verify', protect, paymentLimiter, pay.verifyPayment);
router.post('/payment/fail', protect, paymentLimiter, pay.failPayment);

// Admin Management
router.get('/admin/overview', protect, adminOnly, admin.getOverview);
router.get('/admin/customers', protect, adminOnly, admin.getCustomers);
router.get('/admin/analytics', protect, adminOnly, admin.getAnalytics);
router.get('/admin/settings', protect, adminOnly, admin.getSettings);
router.put('/admin/settings', protect, adminOnly, admin.updateSettings);

router.post('/admin/upload', protect, adminOnly, pizza.uploadImage);
router.post('/admin/pizzas', protect, adminOnly, pizza.createPizza);
router.patch('/admin/pizzas/:id', protect, adminOnly, pizza.updatePizza);
router.delete('/admin/pizzas/:id', protect, adminOnly, pizza.deletePizza);

router.get('/admin/categories', protect, adminOnly, pizza.adminListCategories);
router.post('/admin/categories', protect, adminOnly, pizza.createCategory);
router.patch('/admin/categories/:id', protect, adminOnly, pizza.updateCategory);
router.delete('/admin/categories/:id', protect, adminOnly, pizza.deleteCategory);

router.get('/admin/coupons', protect, adminOnly, coupon.adminList);
router.post('/admin/coupons', protect, adminOnly, coupon.createCoupon);
router.patch('/admin/coupons/:id/toggle', protect, adminOnly, coupon.toggleCoupon);
router.delete('/admin/coupons/:id', protect, adminOnly, coupon.deleteCoupon);

router.get('/admin/reviews', protect, adminOnly, review.adminList);
router.patch('/admin/reviews/:id', protect, adminOnly, review.toggleFeatured);
router.delete('/admin/reviews/:id', protect, adminOnly, review.deleteReview);

router.get('/admin/messages', protect, adminOnly, contact.adminListMessages);
router.patch('/admin/messages/:id', protect, adminOnly, contact.updateMessage);
router.delete('/admin/messages/:id', protect, adminOnly, contact.deleteMessage);

router.get('/orders/admin/all', protect, adminOnly, order.allOrders);
router.patch('/orders/:id/status', protect, adminOnly, order.updateStatus);
router.patch('/orders/:id/archive', protect, adminOnly, order.archiveOrder);
router.patch('/orders/:id/restore', protect, adminOnly, order.restoreOrder);
router.delete('/orders/:id', protect, adminOnly, order.deleteOrder);

router.get('/inventory', protect, adminOnly, inv.list);
router.patch('/inventory/:id', protect, adminOnly, inv.update);
router.post('/inventory/check-alerts', protect, adminOnly, inv.runAlertCheck);

module.exports = router;
