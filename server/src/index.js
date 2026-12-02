require('dotenv').config({ quiet: true }); // must run before ./app is required, because app.js reads process.env

const { devLog } = require('./utils/devLog');
const { describeError } = require('./utils/safeLog');

// Safety nets for anything that escapes the request handlers (route errors are already caught
// by asyncHandler and the central error handler). A stray rejected promise is logged and the server
// keeps running; after an uncaught exception the process state is unknown, so it exits and the
// host (Render) restarts it.
process.on('unhandledRejection', (reason) => {
  console.error(`[unhandledRejection] ${describeError(reason)}`);
});
process.on('uncaughtException', (err) => {
  console.error(`[uncaughtException] ${describeError(err)}`);
  process.exit(1);
});

const app = require('./app');
const connectDB = require('./config/db');

// Fail loudly at startup if a secret is missing (catches Render env var mistakes early)
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`); // names only, never values
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is shorter than 32 characters. Use a long random string.'); // a real security problem: always reported
}

// Notes about OPTIONAL features, for local development only (silent in production). A missing key in
// production shows up in the error log the first time the feature is used (a 503), so nothing is lost.
if (!process.env.STRIPE_SECRET_KEY) {
  devLog('Note: STRIPE_SECRET_KEY is not set, so /api/payments routes will return 503.');
} else if (!/^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY)) {
  devLog('Note: STRIPE_SECRET_KEY is not a test key (sk_test_...), so payments are refused.');
}
if (!process.env.FRONTEND_URL) {
  devLog('Note: FRONTEND_URL is not set, so checkout sessions cannot be created.');
}
if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
  devLog('Note: GEMINI_API_KEY and/or GEMINI_MODEL is not set, so POST /api/ai/suggest will return 503.');
}

const PORT = process.env.PORT || 5000;

(async () => {
  await connectDB();
  app.listen(PORT, () => {
    devLog(`Server listening on port ${PORT}`);
    devLog(`CORS allowed origins: ${app.locals.allowedOrigins.join(', ')}`);
  });
})();
