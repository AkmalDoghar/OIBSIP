class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmail = (v) => typeof v === 'string' && EMAIL_RE.test(v.trim());
// min 8 chars, at least one letter and one number
const isStrongPassword = (v) =>
  typeof v === 'string' && v.length >= 8 && /\d/.test(v) && /[A-Za-z]/.test(v);

module.exports = { ApiError, asyncHandler, ok, isEmail, isStrongPassword };
