require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startStockAlertJob } = require('./jobs/stockAlert');

const PORT = process.env.PORT || 5000;

async function startServer() {
  for (const key of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[key]) throw new Error(`Missing ${key}. Set it in backend/.env before starting locally.`);
  }

  await connectDB();
  startStockAlertJob();
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Backend startup failed:', err.message);
    process.exitCode = 1;
  });
}

module.exports = app;
