const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { v2: cloudinary } = require('cloudinary');
const Inventory = require('../models/Inventory');
const Pizza = require('../models/Pizza');
const Category = require('../models/Category');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MIME_EXT = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const parseCustomPrice = (raw) => {
  if (raw === '' || raw === null || raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new ApiError(400, 'Price must be a valid non-negative number.');
  return n > 0 ? Math.round(n) : null;
};

const slim = (i) => ({ _id: i._id, name: i.name, price: i.price, inStock: i.quantity > 0 });

exports.getOptions = asyncHandler(async (req, res) => {
  const items = await Inventory.find().sort({ name: 1 });
  const by = (c) => items.filter((i) => i.category === c).map(slim);
  ok(res, {
    bases: by('base'),
    sauces: by('sauce'),
    cheeses: by('cheese'),
    vegetables: by('vegetable'),
  });
});

exports.getPizzas = asyncHandler(async (req, res) => {
  const pizzas = await Pizza.find().populate('base sauce cheese vegetables').sort({ isFeatured: -1, name: 1 });
  const data = pizzas.map((p) => {
    const parts = [p.base, p.sauce, p.cheese, ...p.vegetables].filter(Boolean);
    const ingredientPrice = parts.reduce((s, i) => s + i.price, 0);
    const hasCustomPrice = typeof p.customPrice === 'number' && p.customPrice > 0;
    return {
      _id: p._id,
      name: p.name,
      description: p.description,
      category: p.category || 'Classics',
      image: p.image || '/images/pizza-margherita.jpg',
      isFeatured: Boolean(p.isFeatured),
      base: p.base ? slim(p.base) : null,
      sauce: p.sauce ? slim(p.sauce) : null,
      cheese: p.cheese ? slim(p.cheese) : null,
      vegetables: (p.vegetables || []).map(slim),
      ingredientPrice,
      customPrice: hasCustomPrice ? p.customPrice : null,
      price: hasCustomPrice ? p.customPrice : ingredientPrice,
      available: parts.length >= 3 && parts.every((i) => i.quantity > 0),
    };
  });
  ok(res, data);
});

exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  ok(res, categories);
});

exports.uploadImage = asyncHandler(async (req, res) => {
  const { dataUrl } = req.body;
  if (typeof dataUrl !== 'string') throw new ApiError(400, 'Select a valid image file.');
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new ApiError(400, 'Only PNG, JPG, or WEBP images are supported.');

  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 3 * 1024 * 1024) {
    throw new ApiError(400, 'Image size must be under 3 MB.');
  }

  if (process.env.CLOUDINARY_URL) {
    const uploaded = await cloudinary.uploader.upload(dataUrl, {
      folder: 'ovenly/pizzas',
      resource_type: 'image',
    });
    return ok(res, { imageUrl: uploaded.secure_url }, 'Image uploaded.', 201);
  }

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Cloudinary is not configured for persistent image uploads.');
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const ext = MIME_EXT[match[1]] || 'jpg';
  const fileName = `pizza-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, fileName), buf);
  ok(res, { imageUrl: `/uploads/${fileName}` }, 'Image uploaded.', 201);
});

// Admin Menu Management
exports.createPizza = asyncHandler(async (req, res) => {
  const { name, description = '', category = 'Classics', image = '/images/pizza-margherita.jpg', customPrice, isFeatured = false, baseId, sauceId, cheeseId, vegetableIds = [] } = req.body;
  if (!name || name.trim().length < 2) throw new ApiError(400, 'Pizza name must be at least 2 characters.');
  for (const id of [baseId, sauceId, cheeseId]) {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Valid base, sauce, and cheese are required.');
  }
  const vegIds = Array.isArray(vegetableIds) ? vegetableIds.filter((id) => mongoose.isValidObjectId(id)) : [];
  const pizza = await Pizza.create({
    name: name.trim(),
    description: String(description).trim(),
    category: String(category).trim() || 'Classics',
    image: String(image).trim() || '/images/pizza-margherita.jpg',
    customPrice: parseCustomPrice(customPrice),
    isFeatured: Boolean(isFeatured),
    base: baseId,
    sauce: sauceId,
    cheese: cheeseId,
    vegetables: vegIds,
  });
  ok(res, pizza, 'Pizza created.', 201);
});

exports.updatePizza = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid pizza id.');
  const { name, description, category, image, customPrice, isFeatured, baseId, sauceId, cheeseId, vegetableIds } = req.body;
  const update = {};
  if (name !== undefined) {
    if (String(name).trim().length < 2) throw new ApiError(400, 'Pizza name must be at least 2 characters.');
    update.name = String(name).trim();
  }
  if (description !== undefined) update.description = String(description).trim();
  if (category !== undefined) update.category = String(category).trim() || 'Classics';
  if (image !== undefined) update.image = String(image).trim() || '/images/pizza-margherita.jpg';
  if (customPrice !== undefined) update.customPrice = parseCustomPrice(customPrice);
  if (isFeatured !== undefined) update.isFeatured = Boolean(isFeatured);
  if (baseId && mongoose.isValidObjectId(baseId)) update.base = baseId;
  if (sauceId && mongoose.isValidObjectId(sauceId)) update.sauce = sauceId;
  if (cheeseId && mongoose.isValidObjectId(cheeseId)) update.cheese = cheeseId;
  if (Array.isArray(vegetableIds)) update.vegetables = vegetableIds.filter((id) => mongoose.isValidObjectId(id));

  const pizza = await Pizza.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!pizza) throw new ApiError(404, 'Pizza not found.');
  ok(res, pizza, 'Pizza updated.');
});

exports.deletePizza = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid pizza id.');
  const deleted = await Pizza.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Pizza not found.');
  ok(res, null, 'Pizza removed from menu.');
});

// Admin Category CRUD
exports.adminListCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  ok(res, categories);
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description = '', isActive = true } = req.body;
  if (!name || name.trim().length < 2) throw new ApiError(400, 'Category name is required.');
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const cat = await Category.create({ name: name.trim(), slug, description: String(description).trim(), isActive: Boolean(isActive) });
  ok(res, cat, 'Category created.', 201);
});

exports.updateCategory = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid category id.');
  const { name, description, isActive } = req.body;
  const update = {};
  if (name !== undefined && name.trim().length >= 2) {
    update.name = name.trim();
    update.slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  if (description !== undefined) update.description = String(description).trim();
  if (isActive !== undefined) update.isActive = Boolean(isActive);

  const cat = await Category.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!cat) throw new ApiError(404, 'Category not found.');
  ok(res, cat, 'Category updated.');
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid category id.');
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Category not found.');
  ok(res, null, 'Category deleted.');
});
