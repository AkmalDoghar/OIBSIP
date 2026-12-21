const mongoose = require('mongoose');
const Inventory = require('../models/Inventory');
const { checkLowStock } = require('../jobs/stockAlert');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const items = await Inventory.find().sort({ category: 1, name: 1 });
  ok(res, items);
});

exports.update = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid item id.');
  const update = {};
  for (const field of ['quantity', 'threshold', 'price']) {
    if (req.body[field] !== undefined) {
      const n = Number(req.body[field]);
      if (!Number.isFinite(n) || n < 0) throw new ApiError(400, `${field} must be a number, 0 or more.`);
      update[field] = field === 'price' ? n : Math.floor(n);
    }
  }
  if (!Object.keys(update).length) throw new ApiError(400, 'Send quantity, threshold or price to update.');

  const item = await Inventory.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!item) throw new ApiError(404, 'Inventory item not found.');
  ok(res, item, 'Inventory updated.');
});

// Lets the admin run the hourly job on demand (useful for testing)
exports.runAlertCheck = asyncHandler(async (req, res) => {
  const result = await checkLowStock();
  ok(res, result, result.count ? `Alert sent for ${result.count} item(s).` : 'No items are below their threshold.');
});
