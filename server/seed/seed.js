/**
 * Fills the database with what the store needs to run:
 *   1. one admin account (email + password from .env)
 *   2. the 30 products the storefront already uses
 *   3. a few sample orders so the dashboard is not empty
 *
 * Usage:
 *   npm run seed          add what is missing, keep what exists
 *   npm run seed:fresh    delete products, orders and activity_log first
 */
const { connectDatabase, disconnectDatabase } = require('../src/config/db');
const env = require('../src/config/env');
const Admin = require('../src/models/Admin');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');
const ActivityLog = require('../src/models/ActivityLog');
const slugify = require('../src/utils/slugify');
const products = require('./products.json');

const fresh = process.argv.includes('--fresh');

async function seedAdmin() {
  // The admin always matches .env: create it, or move it to the email and
  // password written there. So changing .env and running the seed again is
  // all it takes to change the sign-in.
  const existing = await Admin.findOne({ email: env.adminSeedEmail });
  if (existing) {
    existing.name = env.adminSeedName;
    existing.password = env.adminSeedPassword;
    await existing.save();
    console.log(`[seed] admin updated → ${env.adminSeedEmail} / ${env.adminSeedPassword}`);
    return existing;
  }

  // An admin left over from an older .env would keep its old sign-in, so it goes.
  await Admin.deleteMany({ email: { $ne: env.adminSeedEmail } });

  const admin = await Admin.create({
    name: env.adminSeedName,
    email: env.adminSeedEmail,
    password: env.adminSeedPassword,
    role: 'superadmin',
  });

  console.log(`[seed] admin created → ${env.adminSeedEmail} / ${env.adminSeedPassword}`);
  return admin;
}

async function seedProducts() {
  let created = 0;
  let kept = 0;

  for (const item of products) {
    const existing = await Product.findById(item._id);
    if (existing) {
      kept += 1;
      continue;
    }

    await Product.create({
      _id: item._id,
      name: item.name,
      slug: item.slug || slugify(item.name),
      price: item.price,
      description: item.description || '',
      category: item.category || 'general',
      stock: typeof item.stock === 'number' ? item.stock : 0,
      image: {
        url: (item.image && item.image.url) || '',
        publicId: (item.image && item.image.publicId) || '',
      },
      isDeleted: false,
    });
    created += 1;
  }

  console.log(`[seed] products: ${created} created, ${kept} already there`);
}

async function seedOrders() {
  const count = await Order.countDocuments({});
  if (count > 0) {
    console.log(`[seed] orders: ${count} already there, nothing added`);
    return;
  }

  const pick = async (slug) => Product.findOne({ slug });
  const sneakers = await pick('running-sneakers');
  const headphones = await pick('wireless-headphones');
  const hoodie = await pick('men-hoodie');
  const mat = await pick('yoga-training-mat');

  const samples = [
    {
      customer: {
        fullName: 'Mariam Adel',
        phone: '01012345678',
        city: 'Cairo',
        address: '12 El Nasr Street, Nasr City, floor 3',
        notes: 'Please call before delivery',
      },
      status: 'confirmed',
      lines: [
        { product: sneakers, quantity: 1 },
        { product: headphones, quantity: 1 },
      ],
      daysAgo: 6,
    },
    {
      customer: { fullName: 'Omar Khaled', phone: '01198765432', city: 'Alexandria', address: '5 Corniche Road' },
      status: 'pending',
      lines: [{ product: hoodie, quantity: 2 }],
      daysAgo: 2,
    },
    {
      customer: { fullName: 'Nour Hassan', phone: '01234567890', city: 'Zagazig', address: '7 El Geish Street' },
      status: 'pending',
      lines: [{ product: mat, quantity: 1 }],
      daysAgo: 1,
    },
    {
      customer: { fullName: 'Youssef Samir', phone: '01555667788', city: 'Giza', address: '22 Haram Street' },
      status: 'cancelled',
      lines: [{ product: sneakers, quantity: 2 }],
      daysAgo: 9,
    },
  ];

  for (const sample of samples) {
    const items = sample.lines
      .filter((line) => Boolean(line.product))
      .map((line) => ({
        product: line.product._id,
        name: line.product.name,
        price: line.product.price,
        quantity: line.quantity,
      }));

    if (!items.length) continue;

    const order = await Order.create({
      items,
      customer: sample.customer,
      subtotal: items.reduce((sum, line) => sum + line.price * line.quantity, 0),
      status: sample.status,
    });

    // Backdate the sample so the list looks like real history.
    const when = new Date(Date.now() - sample.daysAgo * 24 * 60 * 60 * 1000);
    await Order.updateOne({ _id: order._id }, { $set: { createdAt: when, updatedAt: when } }, { timestamps: false });
  }

  console.log(`[seed] orders: ${samples.length} sample orders created`);
}

async function run() {
  await connectDatabase();

  if (fresh) {
    await Promise.all([Product.deleteMany({}), Order.deleteMany({}), ActivityLog.deleteMany({})]);
    console.log('[seed] cleared products, orders and activity_log');
  }

  await seedAdmin();
  await seedProducts();
  await seedOrders();

  const [productCount, orderCount] = await Promise.all([
    Product.countDocuments({ isDeleted: false }),
    Order.countDocuments({}),
  ]);

  console.log('');
  console.log(`[seed] done → ${productCount} products, ${orderCount} orders`);
  console.log(`[seed] sign in at http://localhost:4200/admin/login with ${env.adminSeedEmail}`);
  console.log('');

  await disconnectDatabase();
}

run().catch(async (error) => {
  console.error('[seed] failed:', error.message);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
