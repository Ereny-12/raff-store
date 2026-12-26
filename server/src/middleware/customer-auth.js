const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Reads "Authorization: Bearer <token>", checks the signature, loads the
// customer and puts it on req.customer. Admin tokens are rejected here so a
// staff session can never act as a shopper.
const protectCustomer = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Sign in first');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired, sign in again');
  }

  if (payload.role !== 'customer') {
    throw new ApiError(401, 'This token is not a customer session');
  }

  const customer = await Customer.findById(payload.sub);
  if (!customer) {
    throw new ApiError(401, 'This account no longer exists');
  }

  req.customer = customer;
  next();
});

module.exports = { protectCustomer };
