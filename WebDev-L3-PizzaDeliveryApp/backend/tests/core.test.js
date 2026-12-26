const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { computeDiscount } = require('../controllers/couponController');
const { nosqlSanitizer } = require('../middleware/security');
const { isEmail, isStrongPassword } = require('../utils/helpers');

describe('Coupon discount calculations', () => {
  it('applies percentage discount capped by maxDiscount', () => {
    const res = computeDiscount(
      { code: 'WELCOME20', isActive: true, discountPercent: 20, minOrder: 200, maxDiscount: 150 },
      1000
    );
    assert.deepEqual(res, { valid: true, discount: 150 });
  });

  it('rejects inactive, expired, or below-minOrder coupons', () => {
    assert.equal(computeDiscount({ isActive: false, discountPercent: 10 }, 500).valid, false);
    assert.equal(
      computeDiscount({ isActive: true, discountPercent: 10, expiresAt: new Date(Date.now() - 1000) }, 500).valid,
      false
    );
    assert.equal(
      computeDiscount({ code: 'MIN300', isActive: true, discountPercent: 10, minOrder: 300 }, 250).valid,
      false
    );
  });
});

describe('Security sanitizer & validators', () => {
  it('strips MongoDB operator and dotted keys recursively', () => {
    const req = {
      body: { email: { $ne: '' }, 'user.role': 'admin', nested: [{ $gt: 0, safe: 'ok' }] },
      query: { $where: '1==1', page: '1' },
      params: { id: 'abc' },
    };
    let nextCalled = false;
    nosqlSanitizer(req, {}, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.deepEqual(req.body, { email: {}, nested: [{ safe: 'ok' }] });
    assert.deepEqual(req.query, { page: '1' });
  });

  it('validates email format and password complexity', () => {
    assert.equal(isEmail('customer@ovenlypizza.com'), true);
    assert.equal(isEmail('bad-email'), false);
    assert.equal(isStrongPassword('Pizza@123'), true);
    assert.equal(isStrongPassword('onlyletters'), false);
    assert.equal(isStrongPassword('12345678'), false);
  });
});
