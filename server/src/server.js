const app = require('./app');
const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');

async function start() {
  await connectDatabase();

  const server = app.listen(env.port, () => {
    console.log('');
    console.log('  RAFF API is running');
    console.log(`  → http://localhost:${env.port}/api/health`);
    console.log(`  → http://localhost:${env.port}/api/products`);
    console.log(`  → http://localhost:${env.port}/api/admin/auth/login`);
    console.log('');
  });

  const shutdown = async (signal) => {
    console.log(`\n[server] ${signal} received, closing…`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('[server] could not start:', error.message);
  console.error('Is MongoDB running? Check MONGODB_URI inside server/.env');
  process.exit(1);
});
