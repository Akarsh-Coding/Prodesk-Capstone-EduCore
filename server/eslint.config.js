// Lint rules for the backend. Run with:  npm run lint
// The rule that matters here: no console statements, except console.error (used for real errors).
// Any other console method (log, warn, info, debug...) fails the lint, so it cannot creep back in.
module.exports = [
  { ignores: ['node_modules/**'] },
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs' },
    rules: {
      'no-console': ['error', { allow: ['error'] }],
    },
  },
];
