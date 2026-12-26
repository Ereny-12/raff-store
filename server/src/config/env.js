// Reads every setting from the .env file once, so the rest of the code
// never touches process.env directly.
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/raff',
  jwtSecret: process.env.JWT_SECRET || 'raff-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  adminSeedName: process.env.ADMIN_SEED_NAME || 'RAFF Admin',
  adminSeedEmail: (process.env.ADMIN_SEED_EMAIL || 'admin34@gmail.com').toLowerCase(),
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || 'Admin@12345',
};

module.exports = env;
