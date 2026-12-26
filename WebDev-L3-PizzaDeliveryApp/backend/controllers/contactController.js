const mongoose = require('mongoose');
const ContactMessage = require('../models/ContactMessage');
const Setting = require('../models/Setting');
const { sendMail } = require('../config/mailer');
const { ApiError, asyncHandler, ok, isEmail } = require('../utils/helpers');

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

exports.getStoreInfo = asyncHandler(async (req, res) => {
  let setting = await Setting.findOne({ key: 'global' });
  if (!setting) {
    setting = await Setting.create({ key: 'global' });
  }
  ok(res, {
    storeName: setting.storeName || 'Ovenly Artisan Pizzeria',
    supportEmail:
      setting.supportEmail && !setting.supportEmail.endsWith('.test')
        ? setting.supportEmail
        : 'support@ovenlypizza.com',
    supportPhone: setting.supportPhone || '+92 300 1234567',
    storeAddress: setting.storeAddress || '42 Wood-Fired Lane, Gourmet District',
    avgDeliveryMinutes: setting.avgDeliveryMinutes || 30,
  });
});

exports.submitContact = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const subject = String(req.body.subject || 'General Inquiry').trim() || 'General Inquiry';
  const message = String(req.body.message || '').trim();

  if (name.length < 2) throw new ApiError(400, 'Please enter your name.');
  if (!isEmail(email)) throw new ApiError(400, 'Please enter a valid email address.');
  if (message.length < 5) throw new ApiError(400, 'Message must be at least 5 characters.');

  const doc = await ContactMessage.create({
    user: req.user?._id || null,
    name: name.slice(0, 100),
    email: email.slice(0, 140),
    subject: subject.slice(0, 140),
    message: message.slice(0, 1500),
  });

  const adminEmail = process.env.ADMIN_ALERT_EMAIL || process.env.EMAIL_USER;
  if (adminEmail) {
    sendMail({
      to: adminEmail,
      subject: `Ovenly Contact: ${doc.subject} — from ${doc.name}`,
      html: `<p><strong>From:</strong> ${escapeHtml(doc.name)} (${escapeHtml(doc.email)})</p><p><strong>Subject:</strong> ${escapeHtml(doc.subject)}</p><p>${escapeHtml(doc.message).replace(/\n/g, '<br>')}</p>`,
    }).catch(() => {});
  }

  ok(res, doc, 'Message sent! Our team and admin inbox have received it.', 201);
});

exports.adminListMessages = asyncHandler(async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 });
  const unreadCount = messages.filter((m) => m.status === 'Unread').length;
  ok(res, { messages, unreadCount });
});

exports.updateMessage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid message id.');
  const { status, adminNote } = req.body;
  const update = {};
  if (status !== undefined) {
    if (!['Unread', 'Replied', 'Resolved'].includes(status)) {
      throw new ApiError(400, 'Invalid message status.');
    }
    update.status = status;
  }
  if (adminNote !== undefined) update.adminNote = String(adminNote).trim().slice(0, 400);

  const msgDoc = await ContactMessage.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });
  if (!msgDoc) throw new ApiError(404, 'Message not found.');
  ok(res, msgDoc, 'Message updated.');
});

exports.deleteMessage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid message id.');
  const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Message not found.');
  ok(res, null, 'Message deleted.');
});
