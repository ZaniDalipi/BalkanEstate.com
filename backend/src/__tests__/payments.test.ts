/**
 * Payment System Tests
 *
 * Test cases for payment integration
 * Run with: npm test -- --testPathPattern=payments
 */

import request from 'supertest';
import { createApp } from '../app/composition/createApp';
import Product from '../modules/billing/infrastructure/models/Product';
import { csrfHeaders, getAuthToken } from './setup';

// Products and the user are seeded once and only read afterwards.
process.env.KEEP_TEST_DATA = 'true';

// Outside development and production the payment limiter allows no request at all
// (max: 0); limits are covered by general-rate-limit.test.ts.
jest.mock('express-rate-limit', () => {
  const pass = () => (_req: unknown, _res: unknown, next: () => void) => next();
  return Object.assign(pass, { __esModule: true, default: pass, rateLimit: pass, ipKeyGenerator: (ip: string) => ip });
});

const app = createApp();

// Test configuration
let authToken: string;

// Test data
const TEST_USER = {
  email: 'test@balkanestateai.com',
  name: 'Test User',
  country: 'RS', // Serbia
};

const TEST_PRODUCTS = [
  {
    productId: 'pro_monthly',
    name: 'Pro Monthly',
    description: 'Professional monthly subscription',
    price: 25,
    currency: 'EUR',
    billingPeriod: 'monthly',
    isActive: true,
  },
  {
    productId: 'pro_yearly',
    name: 'Pro Yearly',
    description: 'Professional yearly subscription',
    price: 200,
    currency: 'EUR',
    billingPeriod: 'yearly',
    isActive: true,
  },
];

// ============================================================
// TEST SETUP
// ============================================================

beforeAll(async () => {
  // Create test products
  await Product.insertMany(TEST_PRODUCTS);

  // Create test user and get auth token
  authToken = (await getAuthToken(app, TEST_USER)).accessToken;
});

// ============================================================
// COUNTRY ROUTING TESTS
// ============================================================

describe('Payment Provider Routing', () => {

  test('GET /api/payments/supported-countries - returns all supported countries', async () => {
    const res = await request(app)
      .get('/api/payments/supported-countries')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.countries).toBeDefined();
    expect(res.body.countries.length).toBeGreaterThan(0);
  });

  test('GET /api/payments/providers/RS - Serbia routes to Paysera', async () => {
    const res = await request(app)
      .get('/api/payments/providers/RS')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.provider).toBe('paysera');
    expect(res.body.countryCode).toBe('RS');
    expect(res.body.countryName).toBe('Serbia');
  });

  test('GET /api/payments/providers/GR - Greece routes to Paysera', async () => {
    const res = await request(app)
      .get('/api/payments/providers/GR')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.provider).toBe('paysera');
    expect(res.body.countryCode).toBe('GR');
  });

  const allCountries = ['GR', 'HR', 'BG', 'RO', 'SI', 'RS', 'AL', 'BA', 'MK', 'ME', 'XK'];

  test.each(allCountries)('GET /api/payments/providers/%s routes to Paysera', async (country) => {
    const res = await request(app)
      .get(`/api/payments/providers/${country}`)
      .expect(200);

    expect(res.body.provider).toBe('paysera');
  });

  test('Country codes are case-insensitive', async () => {
    const resLower = await request(app).get('/api/payments/providers/rs');
    const resUpper = await request(app).get('/api/payments/providers/RS');

    expect(resLower.body.provider).toBe(resUpper.body.provider);
  });
});

// ============================================================
// PAYMENT CREATION TESTS
// ============================================================

describe('Payment Creation', () => {

  test('POST /api/payments/create-payment - requires authentication', async () => {
    const res = await request(app)
      .post('/api/payments/create-payment')
      .set(csrfHeaders)
      .send({
        planName: 'Pro Monthly',
        planInterval: 'month',
        amount: 25,
        countryCode: 'RS',
      })
      .expect(401);
  });

  test('POST /api/payments/create-payment - validates required fields', async () => {
    const res = await request(app)
      .post('/api/payments/create-payment')
      .set(csrfHeaders)
      .set('Authorization', `Bearer ${authToken}`)
      .send({})
      .expect(400);

    expect(res.body.message).toBeDefined();
  });
});

// ============================================================
// SUBSCRIPTION MANAGEMENT TESTS
// ============================================================

describe('Subscription Management', () => {

  test('GET /api/payments/subscription-status - requires auth', async () => {
    const res = await request(app)
      .get('/api/payments/subscription-status')
      .expect(401);
  });

  test('GET /api/payments/subscription-status - returns status for authenticated user', async () => {
    const res = await request(app)
      .get('/api/payments/subscription-status')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(res.body.isSubscribed).toBeDefined();
  });

  test('POST /api/payments/cancel-subscription - requires auth', async () => {
    const res = await request(app)
      .post('/api/payments/cancel-subscription')
      .set(csrfHeaders)
      .expect(401);
  });
});

// ============================================================
// EDGE CASES & ERROR HANDLING
// ============================================================

describe('Error Handling', () => {

  test('Invalid country code is refused', async () => {
    const res = await request(app)
      .get('/api/payments/providers/INVALID')
      .expect(400);

    expect(res.body.provider).toBeUndefined();
  });

  test('Empty country code handled gracefully', async () => {
    const res = await request(app)
      .get('/api/payments/providers/')
      .expect(404); // Route not matched
  });

  test('Special characters in country code are refused', async () => {
    const res = await request(app)
      .get('/api/payments/providers/<script>')
      .expect(400);

    expect(JSON.stringify(res.body)).not.toContain('<script>');
  });
});
