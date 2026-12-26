const express = require('express');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escape-regex');
const { toAdminOrder } = require('../utils/serializers');
const { activityLogger } = require('../middleware/activity-logger');

const router = express.Router();

const STATUSES = ['pending', 'confirmed', 'cancelled'];

// GET /api/admin/orders?status=&search=&page=&limit=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const filter = {};
    if (req.query.status && STATUSES.includes(String(req.query.status))) {
      filter.status = String(req.query.status);
    }
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ 'customer.fullName': rx }, { 'customer.phone': rx }, { 'customer.city': rx }];
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    res.json({
      status: 'success',
      results: items.length,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      orders: items.map(toAdminOrder),
    });
  }),
);

// GET /api/admin/orders/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new ApiError(404, 'Order not found');
    res.json({ status: 'success', order: toAdminOrder(order) });
  }),
);

// PATCH /api/admin/orders/:id/status  { status } -> logs a status-change row
router.patch(
  '/:id/status',
  activityLogger('status-change', 'order'),
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!STATUSES.includes(String(status))) {
      throw new ApiError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    }

    const order = await Order.findById(req.params.id);
    if (!order) throw new ApiError(404, 'Order not found');

    const previous = order.status;
    order.status = status;
    await order.save();

    res.locals.activity = {
      action: 'status-change',
      entity: 'order',
      entityId: order._id,
      label: `#${String(order._id).slice(-6).toUpperCase()} · ${order.customer.fullName}`,
      changes: [{ field: 'status', from: previous, to: order.status }],
    };

    res.json({ status: 'success', order: toAdminOrder(order) });
  }),
);

module.exports = router;
