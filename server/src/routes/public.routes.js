const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escape-regex');

const router = express.Router();

// The storefront sends "-createdAt", "price", "-price", "name" or "-name".
function buildSort(sort) {
  const allowed = ['createdAt', 'price', 'name'];
  const raw = String(sort || '-createdAt');
  const desc = raw.startsWith('-');
  const field = desc ? raw.slice(1) : raw;
  if (!allowed.includes(field)) return { createdAt: -1 };
  return { [field]: desc ? -1 : 1 };
}

// GET /api/products  (the same filters the shop page uses)
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));

    const filter = { isDeleted: false };
    if (req.query.category) filter.category = String(req.query.category).toLowerCase();
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ name: rx }, { description: rx }];
    }

    const price = req.query.price || {};
    const gte = Number(price.gte);
    const lte = Number(price.lte);
    if (Number.isFinite(gte) || Number.isFinite(lte)) {
      filter.price = {};
      if (Number.isFinite(gte)) filter.price.$gte = gte;
      if (Number.isFinite(lte)) filter.price.$lte = lte;
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(buildSort(req.query.sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({ status: 'success', results: items.length, total, products: items });
  }),
);

// GET /api/products/:slug  (slug or id)
router.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    const key = String(req.params.slug).trim();
    const product = await Product.findOne({
      isDeleted: false,
      $or: [{ slug: key.toLowerCase() }, ...(key.match(/^[0-9a-f]{24}$/i) ? [{ _id: key }] : [])],
    }).lean();

    if (!product) throw new ApiError(404, 'Product not found');
    res.json({ status: 'success', product });
  }),
);

// POST /api/orders  (guest checkout)
router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const { items, customer } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      throw new ApiError(400, 'An order needs at least one item');
    }
    if (!customer || !customer.fullName || !customer.phone) {
      throw new ApiError(400, 'A name and a phone number are required');
    }

    // 1. Check every line first, so a failed order never leaves stock half taken.
    const lines = [];
    for (const item of items) {
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const product = await Product.findOne({ _id: item.product, isDeleted: false });
      if (!product) throw new ApiError(400, 'One of the products no longer exists');
      if (typeof product.stock === 'number' && product.stock < quantity) {
        throw new ApiError(409, `Insufficient stock for ${product.name}`);
      }
      lines.push({ product, quantity });
    }

    // 2. Take the stock.
    for (const line of lines) {
      await Product.updateOne({ _id: line.product._id }, { $inc: { stock: -line.quantity } });
    }

    // 3. Save the order.
    const orderItems = lines.map((line) => ({
      product: line.product._id,
      name: line.product.name,
      price: line.product.price,
      quantity: line.quantity,
    }));

    const order = await Order.create({
      items: orderItems,
      customer: {
        fullName: String(customer.fullName).trim(),
        phone: String(customer.phone).trim(),
        city: customer.city ? String(customer.city).trim() : '',
        address: customer.address ? String(customer.address).trim() : '',
        notes: customer.notes ? String(customer.notes).trim() : '',
      },
      subtotal: orderItems.reduce((sum, line) => sum + line.price * line.quantity, 0),
      status: 'pending',
    });

    res.status(201).json({
      status: 'success',
      message: 'Order received',
      order: {
        _id: order._id,
        items: orderItems,
        customer: order.customer,
        subtotal: order.subtotal,
        status: order.status,
        createdAt: order.createdAt,
      },
    });
  }),
);

module.exports = router;
