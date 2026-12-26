const express = require('express');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escape-regex');
const { toActivityEntry } = require('../utils/serializers');

const router = express.Router();

const ACTIONS = ['login', 'create', 'update', 'delete', 'status-change'];
const ENTITIES = ['product', 'order', 'admin'];

// GET /api/admin/activity-log?action=&entity=&search=&page=&limit=
// Read only: the server writes these rows, nobody edits them.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

    const filter = {};
    if (req.query.action && ACTIONS.includes(String(req.query.action))) {
      filter.action = String(req.query.action);
    }
    if (req.query.entity && ENTITIES.includes(String(req.query.entity))) {
      filter.entity = String(req.query.entity);
    }
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ label: rx }, { 'actor.name': rx }, { 'actor.email': rx }, { ip: rx }];
    }

    const [items, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      ActivityLog.countDocuments(filter),
    ]);

    res.json({
      status: 'success',
      results: items.length,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      entries: items.map(toActivityEntry),
    });
  }),
);

module.exports = router;
