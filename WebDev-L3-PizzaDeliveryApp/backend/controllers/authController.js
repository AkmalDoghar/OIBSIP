const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendMail } = require('../config/mailer');
const { ApiError, asyncHandler, ok, isEmail, isStrongPassword } = require('../utils/helpers');

const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('hex');
const signJwt = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const clientUrl = () => {
  if (!process.env.CLIENT_URL && process.env.VERCEL) {
    throw new ApiError(500, 'CLIENT_URL must be configured for deployed email links.');
  }
  return process.env.CLIENT_URL || 'http://localhost:5173';
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || name.trim().length < 2) throw new ApiError(400, 'Name must be at least 2 characters.');
  if (!isEmail(email)) throw new ApiError(400, 'Enter a valid email address.');
  if (!isStrongPassword(password))
    throw new ApiError(400, 'Password must be at least 8 characters and include a letter and a number.');
  const frontendUrl = clientUrl();

  if (await User.findOne({ email: email.toLowerCase().trim() }))
    throw new ApiError(409, 'An account with this email already exists.');

  const token = newToken();
  // role is always "user" here - admins can only be created by the seed script
  const user = await User.create({
    name: name.trim(),
    email,
    password,
    role: 'user',
    verifyToken: hashToken(token),
    verifyTokenExpiry: Date.now() + 24 * 60 * 60 * 1000,
  });

  const link = `${frontendUrl}/verify-email/${token}`;
  try {
    await sendMail({
      to: user.email,
      subject: 'Verify your Ovenly account',
      text: `Hi ${user.name}, verify your email: ${link}`,
      html: `<p>Hi ${user.name},</p><p>Welcome to Ovenly. Please confirm your email address:</p><p><a href="${link}">Verify my email</a></p><p>This link works for 24 hours.</p>`,
    });
  } catch (err) {
    console.error('Verification email failed:', err.message);
    await User.deleteOne({ _id: user._id });
    throw new ApiError(500, 'Could not send the verification email. Check the server email settings and try again.');
  }

  ok(res, null, 'Account created. Check your email for the verification link.', 201);
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw new ApiError(400, 'Verification token is required.');
  const user = await User.findOne({
    verifyToken: hashToken(token),
    verifyTokenExpiry: { $gt: Date.now() },
  }).select('+verifyToken +verifyTokenExpiry');
  if (!user) throw new ApiError(400, 'This verification link is invalid or has expired.');

  user.isVerified = true;
  user.verifyToken = undefined;
  user.verifyTokenExpiry = undefined;
  await user.save();
  ok(res, null, 'Email verified. You can now log in.');
});

const login = (requiredRole) =>
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!isEmail(email) || !password) throw new ApiError(400, 'Email and password are required.');

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    const valid = user && user.role === requiredRole && (await user.comparePassword(password));
    if (!valid) throw new ApiError(401, 'Incorrect email or password.');
    if (!user.isVerified) throw new ApiError(403, 'Please verify your email before logging in.');

    ok(res, { token: signJwt(user), user: publicUser(user) }, 'Logged in.');
  });

exports.login = login('user');
exports.adminLogin = login('admin');

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!isEmail(email)) throw new ApiError(400, 'Enter a valid email address.');
  const frontendUrl = clientUrl();

  const user = await User.findOne({ email: email.toLowerCase().trim(), role: 'user' });
  if (user) {
    const token = newToken();
    user.resetToken = hashToken(token);
    user.resetTokenExpiry = Date.now() + 60 * 60 * 1000;
    await user.save();
    const link = `${frontendUrl}/reset-password/${token}`;
    try {
      await sendMail({
        to: user.email,
        subject: 'Reset your Ovenly password',
        text: `Reset your password (valid for 1 hour): ${link}`,
        html: `<p>Hi ${user.name},</p><p><a href="${link}">Reset your password</a></p><p>This link works for 1 hour. If you did not ask for this, ignore this email.</p>`,
      });
    } catch (err) {
      console.error('Reset email failed:', err.message);
    }
  }
  // Same response whether or not the account exists
  ok(res, null, 'If that email is registered, a reset link is on its way.');
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token) throw new ApiError(400, 'Reset token is required.');
  if (!isStrongPassword(password))
    throw new ApiError(400, 'Password must be at least 8 characters and include a letter and a number.');

  const user = await User.findOne({
    resetToken: hashToken(token),
    resetTokenExpiry: { $gt: Date.now() },
  }).select('+resetToken +resetTokenExpiry');
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired.');

  user.password = password;
  user.resetToken = undefined;
  user.resetTokenExpiry = undefined;
  await user.save();
  ok(res, null, 'Password updated. You can now log in.');
});

exports.me = asyncHandler(async (req, res) => ok(res, { user: publicUser(req.user) }));
