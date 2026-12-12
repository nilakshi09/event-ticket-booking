import { config as loadEnv } from 'dotenv';

loadEnv({ quiet: true });

// Point every test run at the dedicated test database, never the dev one.
if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is not set. Copy .env.example to .env first.');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

// Tests don't need a real secret; CI has no .env file, so provide a default.
process.env.JWT_SECRET ??= 'test-only-jwt-secret';
