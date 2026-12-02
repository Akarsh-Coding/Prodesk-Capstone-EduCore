// Helpers that make a log line safe to write. An error object (or a request) can carry credentials,
// tokens or user data, so the rules are: describe an error in a few lines instead of dumping the
// whole object, and mask anything that is, or looks like, a secret before it reaches the log.

// Environment variables whose VALUE must never appear in a log line
const SECRET_ENV_NAMES = ['JWT_SECRET', 'STRIPE_SECRET_KEY', 'GEMINI_API_KEY'];

// The password inside MONGO_URI (mongodb://user:PASSWORD@host/...), in BOTH forms: as written in the URI
// (percent-encoded, for example "p%40ss") and decoded ("p@ss"), because either can show up in an error message
function mongoPasswords() {
  const match = /^mongodb(?:\+srv)?:\/\/[^:@/]+:([^@]+)@/i.exec(process.env.MONGO_URI || '');
  if (!match) return [];
  let decoded = match[1];
  try {
    decoded = decodeURIComponent(match[1]);
  } catch {
    // not valid percent-encoding: keep the raw form only
  }
  return [...new Set([match[1], decoded])];
}

// Things that LOOK like secrets, even when the exact value is not known
const PATTERNS = [
  [/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]'],
  [/eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g, '[redacted-jwt]'],
  [/\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9*]{6,}/g, '[redacted-stripe-key]'],
  [/\bwhsec_[A-Za-z0-9]{8,}/g, '[redacted-stripe-secret]'],
  [/AIza[0-9A-Za-z_-]{20,}/g, '[redacted-api-key]'],
  [/(mongodb(?:\+srv)?:\/\/)[^\s/@]+@/gi, '$1[redacted]@'],
  [/\$2[aby]\$\d{2}\$[A-Za-z0-9./]{53}/g, '[redacted-hash]'],
  [/\b(key)(=)[^\s&"',}]+/gi, '$1$2[redacted]'], // key=VALUE (equals only, so "dup key: {...}" is left alone)
  [/(password|passwd|secret|token|api[_-]?key|authorization)(["']?\s*[:=]\s*["']?)[^\s"',}]+/gi, '$1$2[redacted]'],
];

function redactSecrets(input) {
  let text = String(input);
  const exact = [...SECRET_ENV_NAMES.map((name) => process.env[name]), ...mongoPasswords()].filter(
    (value) => typeof value === 'string' && value.length >= 8
  );
  for (const secret of exact) text = text.split(secret).join('[redacted]');
  for (const [pattern, replacement] of PATTERNS) text = text.replace(pattern, replacement);
  return text;
}

// A short description of an error for the server log. It never dumps the object itself (which
// could hold request data, headers or credentials); it uses the message and the first lines of the
// stack, and masks secrets.
function describeError(err, { stack = true, maxLength = 2000 } = {}) {
  let text;
  if (err instanceof Error) {
    text = stack && err.stack ? err.stack.split('\n').slice(0, 8).join('\n') : `${err.name}: ${err.message}`;
  } else if (typeof err === 'string') {
    text = err;
  } else {
    text = `non-error value thrown (${err === null ? 'null' : typeof err})`;
  }
  return redactSecrets(text).slice(0, maxLength);
}

module.exports = { redactSecrets, describeError };
