/**
 * Jest Test Setup
 * Configures the test environment with MongoDB Memory Server
 */

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import express from 'express';
import { setAccountAuthenticator } from '../infrastructure/security/accountAuthenticator';
import { setAccountModel } from '../modules/identity/infrastructure/accounts';
import { setSessionEnder } from '../modules/users/application/sessionEnder';

// What the composition root does at start-up: requests are signed in by the identity module.
// Loaded when first used, so a suite's jest.mock of a model still applies.
type Identity = typeof import('../modules/identity');
setAccountAuthenticator((token) => (require('../modules/identity') as Identity).authenticateToken(token));
setAccountModel(() => (require('../modules/users/models') as typeof import('../modules/users/models')).User);
setSessionEnder((userId, reason) => (require('../modules/identity') as Identity).endAllSessions(userId, reason));

let mongoServer: MongoMemoryServer | undefined;

/**
 * A suite that touches no collection can opt out of the in-memory database by
 * setting `process.env.SKIP_TEST_DB = 'true'` at the top of its file — module
 * bodies run after this file registers its hooks but before they execute, so
 * the flag is read in time.
 *
 * Worth having for suites that mock their models: `MongoMemoryServer.create()`
 * downloads a mongod binary on first use, which costs every one of those
 * suites tens of seconds for a database they never query, and fails outright
 * where that download is unreachable.
 */
const usesDatabase = () => process.env.SKIP_TEST_DB !== 'true';

/**
 * A suite that seeds once in `beforeAll` and only reads afterwards sets
 * `process.env.KEEP_TEST_DATA = 'true'`: the database is then emptied after
 * the whole file instead of after every test.
 */
const keepsData = () => process.env.KEEP_TEST_DATA === 'true';

// Setup before all tests
beforeAll(async () => {
  if (!usesDatabase()) return;

  // Create an in-memory MongoDB instance
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();

  // Connect mongoose to the in-memory database
  await mongoose.connect(mongoUri);
});

// Cleanup after each test
afterEach(async () => {
  if (!usesDatabase() || keepsData()) return;

  // Clear all collections after each test
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// Cleanup after all tests
afterAll(async () => {
  // Guarded rather than assumed: when startup itself failed, an unguarded
  // `mongoServer.stop()` throws in teardown and buries the real error.
  await mongoose.disconnect();
  await mongoServer?.stop();
});

// Set environment variables for testing
process.env.NODE_ENV = 'test';
// A site built in ./dist would answer unknown URLs with its index.html instead of a 404.
process.env.FRONTEND_DIST_PATH = '/no-built-site-in-tests';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
process.env.JWT_EXPIRES_IN = '1d';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.ENCRYPTION_KEY = 'test-encryption-key-must-be-32-chars!!';
process.env.FIELD_ENCRYPTION_KEY = 'test-encryption-key-must-be-32-chars!!';

/**
 * Creates mock user data matching the User model schema.
 * Single source of truth — if the schema changes, fix it here only.
 */
export const createMockUser = (overrides: Record<string, any> = {}) => ({
  name: 'Test User',
  email: `test-${Date.now()}@example.com`,
  password: 'S3cur€Pass!x9Kw',
  role: 'buyer',
  isEmailVerified: true,
  ...overrides,
});

/**
 * Creates a mock user signup payload for the /api/auth/signup endpoint.
 */
export const createSignupPayload = (overrides: Record<string, any> = {}) => ({
  name: 'Test User',
  email: `test-${Date.now()}@example.com`,
  password: 'S3cur€Pass!x9Kw',
  // Signup refuses a request without a phone number (PHONE_REQUIRED).
  phone: '+38344123456',
  ...overrides,
});

/** A matching CSRF cookie and header, for mutations sent to the whole app (`createApp`). */
export const csrfHeaders = { Cookie: '__csrf=test-csrf-token', 'X-CSRF-Token': 'test-csrf-token' };

/** Name of the refresh-token cookie (modules/identity/presentation/cookieUtils.ts). */
const REFRESH_COOKIE = 'balkan_rt';

/**
 * The refresh token of an auth response. It is only ever sent as an httpOnly
 * cookie (never in the body), so tests read it from Set-Cookie.
 */
export const readRefreshCookie = (res: { headers: Record<string, unknown> }) => {
  const header = res.headers['set-cookie'];
  const cookies: string[] = Array.isArray(header) ? header : typeof header === 'string' ? [header] : [];
  const cookie = cookies.find((c) => c.startsWith(`${REFRESH_COOKIE}=`));
  if (!cookie) return null;
  return {
    token: decodeURIComponent(cookie.split(';')[0].split('=').slice(1).join('=')),
    httpOnly: /;\s*HttpOnly/i.test(cookie),
  };
};

/**
 * Signs up a user via the API and returns the accessToken.
 * Centralizes token extraction so tests don't break if response shape changes.
 */
export const getAuthToken = async (app: express.Application, userOverrides: Record<string, any> = {}) => {
  const payload = createSignupPayload(userOverrides);

  const res = await request(app)
    .post('/api/auth/signup')
    .send(payload);

  return {
    accessToken: res.body.accessToken,
    refreshToken: readRefreshCookie(res)?.token,
    user: res.body.user,
    signupPayload: payload,
  };
};

/**
 * Persists a user directly to the database using mongoose.
 * Use this when you need a user without going through the signup API.
 */
export const createTestUserInDb = async (overrides: Record<string, any> = {}) => {
  const User = mongoose.model('User');
  return User.create(createMockUser(overrides));
};
