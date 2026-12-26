const express = require('express');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { protectCustomer } = require('../middleware/customer-auth');
const loginThrottle = require('../middleware/login-throttle');

const router = express.Router();

// Same rule the storefront form uses: 8+ characters, at least one letter and one number.
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(customer) {
  return jwt.sign({ sub: String(customer._id), role: 'customer' }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

// POST /api/auth/signup  { name, email, password } -> { status, message, user }
// The account is ready to use at once: no email step, so sign up then sign in.
router.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    if (cleanName.length < 3) {
      throw new ApiError(400, 'Enter your name (at least 3 letters)');
    }
    if (!EMAIL_RULE.test(cleanEmail)) {
      throw new ApiError(400, 'Enter a valid email');
    }
    if (!PASSWORD_RULE.test(cleanPassword)) {
      throw new ApiError(400, 'The password needs 8 characters, with a letter and a number');
    }

    const existing = await Customer.findOne({ email: cleanEmail }).lean();
    if (existing) {
      throw new ApiError(409, 'This email already has an account with us');
    }

    const customer = await Customer.create({
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword,
      isConfirmed: true,
    });

    res.status(201).json({
      status: 'success',
      message: 'Account created',
      user: customer.toSafeJSON(),
    });
  }),
);

// POST /api/auth/login  { email, password } -> { status, token, user }
router.post(
  '/login',
  loginThrottle(),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }

    const customer = await Customer.findOne({
      email: String(email).trim().toLowerCase(),
    }).select('+password');

    if (!customer) {
      throw new ApiError(404, 'We have no account with this email');
    }
    if (!(await customer.comparePassword(String(password)))) {
      throw new ApiError(401, 'The email or the password is not right');
    }

    customer.lastLoginAt = new Date();
    await customer.save({ validateBeforeSave: false });

    res.json({
      status: 'success',
      token: signToken(customer),
      user: customer.toSafeJSON(),
    });
  }),
);

// GET /api/auth/me -> the signed in customer (used to restore a session)
router.get('/me', protectCustomer, (req, res) => {
  res.json({ status: 'success', user: req.customer.toSafeJSON() });
});

// PATCH /api/auth/profile  { name } -> the updated customer
router.patch(
  '/profile',
  protectCustomer,
  asyncHandler(async (req, res) => {
    const name = String((req.body || {}).name || '').trim();

    if (name.length < 3) {
      throw new ApiError(400, 'Enter your name (at least 3 letters)');
    }

    req.customer.name = name;
    await req.customer.save({ validateBeforeSave: false });

    res.json({ status: 'success', user: req.customer.toSafeJSON() });
  }),
);

// POST /api/auth/logout -> the token is dropped in the browser
router.post('/logout', protectCustomer, (req, res) => {
  res.json({ status: 'success', message: 'Signed out' });
});

module.exports = router;
