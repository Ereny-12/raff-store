const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const env = require('./config/env');
const publicRoutes = require('./routes/public.routes');
const customerAuthRoutes = require('./routes/auth.routes');
const adminAuthRoutes = require('./routes/admin-auth.routes');
const adminStatsRoutes = require('./routes/admin-stats.routes');
const adminProductRoutes = require('./routes/admin-products.routes');
const adminOrderRoutes = require('./routes/admin-orders.routes');
const adminActivityRoutes = require('./routes/admin-activity.routes');
const { protectAdmin } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error-handler');

const app = express();

app.set('trust proxy', true);
app.use(cors({ origin: env.corsOrigin.length ? env.corsOrigin : true }));
app.use(express.json({ limit: '1mb' }));

// Quick check that the API and the database are alive.
app.get('/api/health', (req, res) => {
  res.json({
    status: 'success',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
  });
});

// Customer sign-up, sign-in and profile (the storefront shop pages).
app.use('/api/auth', customerAuthRoutes);

// Public storefront routes (what the shop pages already call).
app.use('/api', publicRoutes);

// Admin routes: login is public, everything else needs a valid token.
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/stats', protectAdmin, adminStatsRoutes);
app.use('/api/admin/products', protectAdmin, adminProductRoutes);
app.use('/api/admin/orders', protectAdmin, adminOrderRoutes);
app.use('/api/admin/activity-log', protectAdmin, adminActivityRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
