const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');
const { toAdminOrder, toActivityEntry } = require('../utils/serializers');

const router = express.Router();

const LOW_STOCK_THRESHOLD = 5;

// GET /api/admin/stats -> the numbers on the dashboard, counted in MongoDB
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [
      products,
      lowStock,
      outOfStock,
      orders,
      pendingOrders,
      confirmedOrders,
      cancelledOrders,
      revenueRows,
      recentOrders,
      recentActivity,
    ] = await Promise.all([
      Product.countDocuments({ isDeleted: false }),
      Product.countDocuments({ isDeleted: false, stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
      Product.countDocuments({ isDeleted: false, stock: { $lte: 0 } }),
      Order.countDocuments({}),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'confirmed' }),
      Order.countDocuments({ status: 'cancelled' }),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$subtotal' } } },
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(5),
      ActivityLog.find({}).sort({ createdAt: -1 }).limit(6),
    ]);

    res.json({
      status: 'success',
      stats: {
        products,
        lowStock,
        outOfStock,
        orders,
        pendingOrders,
        confirmedOrders,
        cancelledOrders,
        revenue: revenueRows.length ? revenueRows[0].total : 0,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
        recentOrders: recentOrders.map(toAdminOrder),
        recentActivity: recentActivity.map(toActivityEntry),
      },
    });
  }),
);

module.exports = router;
