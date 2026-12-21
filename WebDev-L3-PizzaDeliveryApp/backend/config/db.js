const mongoose = require('mongoose');

let connectionPromise;

module.exports = async function connectDB() {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1) return mongoose;
  if (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3) {
    connectionPromise = undefined;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI).catch((err) => {
      connectionPromise = undefined;
      throw err;
    });
  }

  const connection = await connectionPromise;
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
  return connection;
};
