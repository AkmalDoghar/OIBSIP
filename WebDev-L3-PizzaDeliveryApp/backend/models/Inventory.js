const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema(
  {
    category: { type: String, enum: ['base', 'sauce', 'cheese', 'vegetable'], required: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    threshold: { type: Number, required: true, min: 0, default: 20 },
    price: { type: Number, required: true, min: 0, default: 0 }, // INR per pizza
  },
  { timestamps: true }
);

inventorySchema.index({ category: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Inventory', inventorySchema);
