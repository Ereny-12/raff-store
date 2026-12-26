const express = require('express');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escape-regex');
const slugify = require('../utils/slugify');
const { toAdminProduct } = require('../utils/serializers');
const { activityLogger, diffFields } = require('../middleware/activity-logger');

const router = express.Router();

// Fields an admin may change. Anything else in the body is ignored.
const EDITABLE_FIELDS = ['name', 'price', 'description', 'category', 'stock', 'image.url'];

// GET /api/admin/products?search=&category=&page=&limit=&includeDeleted=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const filter = {};
    if (req.query.includeDeleted !== 'true') {
      filter.isDeleted = false;
    }
    if (req.query.category) {
      filter.category = String(req.query.category).toLowerCase();
    }
    if (req.query.search && String(req.query.search).trim()) {
      const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { slug: rx }];
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      status: 'success',
      results: items.length,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      products: items.map(toAdminProduct),
    });
  }),
);

// GET /api/admin/products/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found');
    res.json({ status: 'success', product: toAdminProduct(product) });
  }),
);

// POST /api/admin/products -> creates a product and logs it
router.post(
  '/',
  activityLogger('create', 'product'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};

    if (!body.name || String(body.name).trim().length < 2) {
      throw new ApiError(400, 'The product name is required');
    }
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new ApiError(400, 'The price must be zero or more');
    }

    const product = await Product.create({
      name: String(body.name).trim(),
      slug: body.slug ? slugify(body.slug) : undefined,
      price,
      description: body.description ? String(body.description).trim() : '',
      category: body.category ? String(body.category).trim().toLowerCase() : 'general',
      stock: Number.isFinite(Number(body.stock)) ? Math.max(0, Number(body.stock)) : 0,
      image: { url: body.imageUrl ? String(body.imageUrl).trim() : '' },
    });

    res.locals.activity = {
      action: 'create',
      entity: 'product',
      entityId: product._id,
      label: product.name,
      changes: [
        { field: 'price', from: null, to: product.price },
        { field: 'stock', from: null, to: product.stock },
      ],
    };

    res.status(201).json({ status: 'success', product: toAdminProduct(product) });
  }),
);

// PATCH /api/admin/products/:id -> updates a product and logs exactly what changed
router.patch(
  '/:id',
  activityLogger('update', 'product'),
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product || product.isDeleted) throw new ApiError(404, 'Product not found');

    const before = product.toObject();
    const body = req.body || {};

    if (body.name !== undefined) {
      if (String(body.name).trim().length < 2) throw new ApiError(400, 'The product name is required');
      product.name = String(body.name).trim();
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) throw new ApiError(400, 'The price must be zero or more');
      product.price = price;
    }
    if (body.description !== undefined) product.description = String(body.description).trim();
    if (body.category !== undefined) {
      product.category = String(body.category).trim().toLowerCase() || 'general';
    }
    if (body.stock !== undefined) {
      const stock = Number(body.stock);
      if (!Number.isFinite(stock) || stock < 0) throw new ApiError(400, 'The stock must be zero or more');
      product.stock = stock;
    }
    if (body.imageUrl !== undefined) {
      product.image = { url: String(body.imageUrl).trim(), publicId: product.image?.publicId || '' };
    }

    const changes = diffFields(before, product.toObject(), EDITABLE_FIELDS);
    await product.save();

    res.locals.activity = {
      action: 'update',
      entity: 'product',
      entityId: product._id,
      label: product.name,
      changes,
    };

    res.json({ status: 'success', product: toAdminProduct(product), changes });
  }),
);

// DELETE /api/admin/products/:id -> soft delete (the row stays, the store hides it)
router.delete(
  '/:id',
  activityLogger('delete', 'product'),
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product || product.isDeleted) throw new ApiError(404, 'Product not found');

    product.isDeleted = true;
    await product.save();

    res.locals.activity = {
      action: 'delete',
      entity: 'product',
      entityId: product._id,
      label: product.name,
      changes: [{ field: 'isDeleted', from: false, to: true }],
    };

    res.json({ status: 'success', message: 'Product deleted', id: String(product._id) });
  }),
);

module.exports = router;
