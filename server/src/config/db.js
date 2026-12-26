// One place that opens and closes the MongoDB connection.
const mongoose = require('mongoose');
const env = require('./env');

async function connectDatabase(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  const { host, name } = mongoose.connection;
  console.log(`[db] connected to ${host}/${name}`);
  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  console.log('[db] disconnected');
}

module.exports = { connectDatabase, disconnectDatabase };
