const dns = require('node:dns');
const mongoose = require('mongoose');
const { devLog } = require('../utils/devLog');
const { describeError } = require('../utils/safeLog');

dns.setServers(['8.8.8.8', '8.8.4.4']);

async function connectDB() {
  mongoose.connection.on('error', (err) => {
    console.error(`[mongodb] connection error: ${describeError(err, { stack: false })}`);
  });
  mongoose.connection.on('disconnected', () => {
    console.error('[mongodb] disconnected');
  });

  try {
    const { connection } = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000, // fail fast instead of hanging if Atlas is unreachable
    });
    // Local development only (silent in production). Never log MONGO_URI itself: it contains the password
    devLog(`MongoDB connected: ${connection.host} / database "${connection.name}"`);
  } catch (err) {
    console.error(`[mongodb] connection failed: ${describeError(err, { stack: false })}`);
    process.exit(1);
  }
}

module.exports = connectDB;
