// Usage: npm run seed
// Seeds admin, inventory, categories, signature pizzas with images, coupons, and settings.
// Safe to re-run: existing inventory stock levels are NOT reset.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Inventory = require('../models/Inventory');
const Pizza = require('../models/Pizza');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const Setting = require('../models/Setting');

const threshold = Number(process.env.STOCK_THRESHOLD) || 20;

const ITEMS = {
  base: [['Classic Hand-Tossed', 120], ['Thin Crust', 110], ['Cheese Burst', 160], ['Whole Wheat', 130], ['Multigrain', 140]],
  sauce: [['Tomato Marinara', 30], ['Spicy Arrabbiata', 35], ['Garlic Cream', 40], ['Basil Pesto', 45], ['Smoky BBQ', 40]],
  cheese: [['Mozzarella', 60], ['Cheddar', 55], ['Parmesan', 70], ['Vegan Cheese', 80]],
  vegetable: [['Onion', 15], ['Capsicum', 20], ['Mushroom', 30], ['Black Olives', 25], ['Sweet Corn', 20], ['Tomato', 15], ['Jalapeno', 20], ['Paneer', 40]],
};

const CATEGORIES = [
  { name: 'Classics', slug: 'classics', description: 'Timeless Neapolitan & stone-oven favorites.' },
  { name: 'Spicy', slug: 'spicy', description: 'Fiery arrabbiata, jalapeno & bold flavors.' },
  { name: 'Gourmet', slug: 'gourmet', description: 'Chef-crafted basil pesto, multigrain & cheese burst creations.' },
  { name: 'Vegetarian', slug: 'vegetarian', description: 'Fresh garden harvests and crisp toppings.' },
];

const PIZZAS = [
  ['Margherita', 'Simple and honest: marinara, mozzarella and fresh tomato.', 'Classics', '/images/pizza-margherita.jpg', true, 'Classic Hand-Tossed', 'Tomato Marinara', 'Mozzarella', ['Tomato']],
  ['Farmhouse', 'Onion, capsicum, mushroom and corn on a hand-tossed base.', 'Vegetarian', '/images/pizza-farmhouse.jpg', true, 'Classic Hand-Tossed', 'Tomato Marinara', 'Mozzarella', ['Onion', 'Capsicum', 'Mushroom', 'Sweet Corn']],
  ['Fire Garden', 'Arrabbiata sauce, jalapeno and olives on thin crust.', 'Spicy', '/images/pizza-fire-garden.jpg', true, 'Thin Crust', 'Spicy Arrabbiata', 'Cheddar', ['Jalapeno', 'Black Olives', 'Onion']],
  ['Pesto Paneer', 'Basil pesto, paneer and capsicum on multigrain.', 'Gourmet', '/images/pizza-pesto.jpg', true, 'Multigrain', 'Basil Pesto', 'Parmesan', ['Paneer', 'Capsicum']],
  ['Burst Supreme', 'Cheese burst crust with smoky BBQ and a full vegetable load.', 'Gourmet', '/images/pizza-supreme.jpg', true, 'Cheese Burst', 'Smoky BBQ', 'Mozzarella', ['Onion', 'Capsicum', 'Mushroom', 'Paneer']],
];

const COUPONS = [
  { code: 'WELCOME20', title: 'Get 20% OFF on your first order!', description: 'Flat 20% off up to ₹200 on orders above ₹200.', discountPercent: 20, minOrder: 200, maxDiscount: 200 },
  { code: 'OVEN15', title: 'Flat 15% Wood-Fired Deal', description: 'Save 15% on any gourmet or classic order.', discountPercent: 15, minOrder: 150, maxDiscount: 150 },
  { code: 'FEAST30', title: '30% Party Feast Offer', description: '30% off up to ₹350 on orders above ₹550.', discountPercent: 30, minOrder: 550, maxDiscount: 350 },
];

(async () => {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding the admin account.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  // Admin
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  let admin = await User.findOne({ email });
  if (!admin) admin = new User({ email });
  admin.name = process.env.ADMIN_NAME || 'Pizza Admin';
  admin.password = password;
  admin.role = 'admin';
  admin.isVerified = true;
  await admin.save();
  console.log(`Admin ready: ${email}`);

  // Inventory
  const map = {};
  for (const [category, list] of Object.entries(ITEMS)) {
    for (const [name, price] of list) {
      const item = await Inventory.findOneAndUpdate(
        { category, name },
        { $setOnInsert: { quantity: 100, threshold, price } },
        { upsert: true, new: true }
      );
      map[name] = item._id;
    }
  }
  console.log(`Inventory ready: ${Object.keys(map).length} items`);

  // Categories
  for (const cat of CATEGORIES) {
    await Category.findOneAndUpdate({ slug: cat.slug }, cat, { upsert: true });
  }
  console.log(`Categories ready: ${CATEGORIES.length}`);

  // Pizzas
  for (const [name, description, category, image, isFeatured, base, sauce, cheese, veg] of PIZZAS) {
    await Pizza.findOneAndUpdate(
      { name },
      { name, description, category, image, isFeatured, base: map[base], sauce: map[sauce], cheese: map[cheese], vegetables: veg.map((v) => map[v]) },
      { upsert: true }
    );
  }
  console.log(`Pizzas ready: ${PIZZAS.length}`);

  // Coupons
  for (const c of COUPONS) {
    await Coupon.findOneAndUpdate({ code: c.code }, { $setOnInsert: c }, { upsert: true });
  }
  console.log(`Coupons ready: ${COUPONS.length}`);

  // Global Settings
  await Setting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', stockThreshold: threshold } },
    { upsert: true }
  );
  console.log('Settings ready');

  await mongoose.disconnect();
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
