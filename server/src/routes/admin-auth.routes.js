const express = require('express');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { protectAdmin } = require('../middleware/auth');
const { activityLogger } = require('../middleware/activity-logger');
const loginThrottle = require('../middleware/login-throttle');

const router = express.Router();

// POST /api/admin/auth/login  { email, password } -> { token, admin }
router.post(
  '/login',
  loginThrottle(),
  activityLogger('login', 'admin'),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }

    const admin = await Admin.findOne({ email: String(email).trim().toLowerCase() }).select(
      '+password',
    );

    if (!admin || !(await admin.comparePassword(String(password)))) {
      throw new ApiError(401, 'The email or the password is not right');
    }

    admin.lastLoginAt = new Date();
    await admin.save({ validateBeforeSave: false });

    const token = jwt.sign({ sub: String(admin._id), role: admin.role }, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn,
    });

    // Picked up by activityLogger -> one row in activity_log for every sign in.
    res.locals.activity = {
      action: 'login',
      entity: 'admin',
      entityId: admin._id,
      label: admin.email,
      actor: { id: admin._id, name: admin.name, email: admin.email },
    };

    res.json({ status: 'success', token, admin: admin.toSafeJSON() });
  }),
);

// GET /api/admin/auth/me -> the signed in admin (used to restore a session)
router.get('/me', protectAdmin, (req, res) => {
  res.json({ status: 'success', admin: req.admin.toSafeJSON() });
});

// POST /api/admin/auth/logout -> the token is dropped in the browser
router.post('/logout', protectAdmin, (req, res) => {
  res.json({ status: 'success', message: 'Signed out' });
});

module.exports = router;
