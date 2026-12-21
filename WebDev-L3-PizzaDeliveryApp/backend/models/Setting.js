const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    storeName: { type: String, default: 'Ovenly Artisan Pizzeria' },
    supportEmail: { type: String, default: 'support@ovenlypizza.com' },
    supportPhone: { type: String, default: '+92 300 1234567' },
    storeAddress: { type: String, default: '42 Wood-Fired Lane, Gourmet District' },
    avgDeliveryMinutes: { type: Number, default: 30, min: 10, max: 120 },
    stockThreshold: { type: Number, default: 20, min: 1, max: 500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
