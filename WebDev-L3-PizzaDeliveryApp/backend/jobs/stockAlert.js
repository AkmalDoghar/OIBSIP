const cron = require('node-cron');
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const { sendMail } = require('../config/mailer');

async function checkLowStock() {
  const low = await Inventory.find({ $expr: { $lt: ['$quantity', '$threshold'] } }).sort({ category: 1, name: 1 });
  if (!low.length) return { count: 0, items: [] };

  let to = process.env.ADMIN_ALERT_EMAIL || process.env.EMAIL_USER;
  if (!to) {
    const admin = await User.findOne({ role: 'admin' });
    to = admin && admin.email;
  }
  if (!to) return { count: low.length, items: low, emailed: false };

  const rows = low
    .map((i) => `<tr><td>${i.category}</td><td>${i.name}</td><td>${i.quantity}</td><td>${i.threshold}</td></tr>`)
    .join('');
  await sendMail({
    to,
    subject: `Low stock alert: ${low.length} item(s) need restocking`,
    text: low.map((i) => `${i.category} - ${i.name}: ${i.quantity} left (threshold ${i.threshold})`).join('\n'),
    html: `<p>These inventory items are below their threshold:</p>
      <table border="1" cellpadding="6" cellspacing="0">
      <tr><th>Category</th><th>Item</th><th>In stock</th><th>Threshold</th></tr>${rows}</table>`,
  });
  return { count: low.length, items: low, emailed: true };
}

// Runs at minute 0 of every hour
function startStockAlertJob() {
  cron.schedule('0 * * * *', async () => {
    try {
      const r = await checkLowStock();
      console.log(`[stockAlert] ${r.count} low-stock item(s)`);
    } catch (err) {
      console.error('[stockAlert] failed:', err.message);
    }
  });
  console.log('Stock alert job scheduled (hourly).');
}

module.exports = { startStockAlertJob, checkLowStock };
