const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Reads "Authorization: Bearer <token>", checks the signature, loads the admin
// and puts it on req.admin so every route after this knows who is acting.
const protectAdmin = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Sign in as an admin first');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired, sign in again');
  }

  const admin = await Admin.findById(payload.sub);
  if (!admin) {
    throw new ApiError(401, 'This admin account no longer exists');
  }

  req.admin = admin;
  next();
});

// Second layer for the few routes that only a super admin may run.
function requireSuperAdmin(req, res, next) {
  if (req.admin && req.admin.role === 'superadmin') {
    return next();
  }
  return next(new ApiError(403, 'Only a super admin can do this'));
}

module.exports = { protectAdmin, requireSuperAdmin };
