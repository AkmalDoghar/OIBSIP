require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('../models/Order');

(async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required to create database indexes.');
    await mongoose.connect(process.env.MONGO_URI);
    await Order.createIndexes();
    console.log('Order indexes are up to date.');
  } catch (error) {
    console.error('Failed to create order indexes:', error);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch((error) => {
        console.error('Failed to disconnect from MongoDB:', error);
        process.exitCode = 1;
      });
    }
  }
})();
