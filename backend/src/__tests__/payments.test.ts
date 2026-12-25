/**
 * Payment System Tests
 *
 * Test cases for payment integration
 * Run with: npm test -- --testPathPattern=payments
 */

import request from 'supertest';
import express from 'express';
import authRoutes from '../routes/authRoutes';
import paymentRoutes from '../routes/paymentRoutes';
import Product from '../models/Product';
import { getAuthToken } from './setup';

// Test configuration
let authToken: string;

// Test data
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

// The routes alone: importing the server would start it, with its own database connection.
const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentRoutes);

// setup.ts connects the database and empties it after every test.
beforeEach(async () => {
  await Product.insertMany(TEST_PRODUCTS);
  ({ accessToken: authToken } = await getAuthToken(app));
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

  test('GET /api/payments/providers/RS - Serbia routes to paysera', async () => {
    const res = await request(app)
      .get('/api/payments/providers/RS')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.provider).toBe('paysera');
    expect(res.body.countryCode).toBe('RS');
    expect(res.body.countryName).toBe('Serbia');
  });

  test('GET /api/payments/providers/GR - Greece routes to paysera', async () => {
    const res = await request(app)
      .get('/api/payments/providers/GR')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.provider).toBe('paysera');
    expect(res.body.countryCode).toBe('GR');
  });

  const allCountries = ['GR', 'HR', 'BG', 'RO', 'SI', 'RS', 'AL', 'BA', 'MK', 'ME', 'XK'];

  test.each(allCountries)('GET /api/payments/providers/%s routes to paysera', async (country) => {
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
      .expect(401);
  });
});

// ============================================================
// EDGE CASES & ERROR HANDLING
// ============================================================

describe('Error Handling', () => {

  test('Unknown country returns the default provider', async () => {
    const res = await request(app)
      .get('/api/payments/providers/XX')
      .expect(200);

    expect(res.body.provider).toBe('paysera');
  });

  test('Empty country code handled gracefully', async () => {
    const res = await request(app)
      .get('/api/payments/providers/')
      .expect(404); // Route not matched
  });

  test('What is not a country code is refused', async () => {
    for (const code of ['INVALID', '<script>']) {
      const res = await request(app).get(`/api/payments/providers/${encodeURIComponent(code)}`).expect(400);
      expect(res.text).not.toContain('<script>');
    }
  });
});
