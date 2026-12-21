const path = require('path');
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { securityHeaders, nosqlSanitizer } = require('./middleware/security');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  /^http:\/\/\[::1\]:\d+$/,
];

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(cors({ origin: allowedOrigins }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/admin/upload', express.json({ limit: '5mb' }));
app.use(express.json({ limit: '100kb' }));
app.use(nosqlSanitizer);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Ovenly API is running' }));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
