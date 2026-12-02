// Startup notes for LOCAL DEVELOPMENT only. Silent whenever NODE_ENV is "production" (the setting on Render).
// It writes to stdout directly on purpose, so the backend writes nothing to the console except errors.
exports.devLog = (message) => {
  if (process.env.NODE_ENV !== 'production') process.stdout.write(`${message}\n`);
};
