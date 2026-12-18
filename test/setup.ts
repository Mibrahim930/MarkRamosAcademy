// Loaded before every test file (see "test" in package.json). The tests
// never touch a real database, send email or call an API: these are emptied
// so that a developer's .env cannot switch any of that on (config.ts loads
// .env, but Node never overrides a variable that is already set, and an
// empty value counts as unset).
for (const key of [
  'DATABASE_URL',
  'RESEND_API_KEY',
  'OWNER_EMAIL',
  'EMAIL_TEST_RECIPIENT',
  'ANTHROPIC_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'TURNSTILE_SITE_KEY',
  'ADMIN_PASSWORD',
  'SESSION_SECRET',
]) {
  process.env[key] = '';
}
