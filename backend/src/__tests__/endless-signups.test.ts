import express from 'express';
import request from 'supertest';

jest.mock('../services/emailService', () => ({
  __esModule: true, default: {}, sendEmail: jest.fn().mockResolvedValue(undefined), sendWelcomeEmail: jest.fn(),
  sendEmailVerification: jest.fn().mockResolvedValue(undefined),
}));

/* eslint-disable import/first */
import AuthAttempt from '../modules/identity/infrastructure/models/AuthAttempt';
import User from '../models/User';
import authRoutes from '../routes/authRoutes';
import { createSignupPayload } from './setup';

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use('/api/auth', authRoutes);

const signUp = (n: number, from = '203.0.113.7', over = {}) => request(app).post('/api/auth/signup')
  .set('X-Forwarded-For', from).send(createSignupPayload({ email: `loop${n}@example.com`, ...over }));

describe('A script that keeps making accounts', () => {
  it('has to wait after ten, longer each time, while other visitors sign up as usual', async () => {
    for (let n = 1; n <= 10; n++) expect((await signUp(n)).status).toBe(201);

    const refused = await signUp(11);
    expect(refused.status).toBe(429);
    expect(refused.body).toMatchObject({ code: 'RATE_LIMITED' });
    expect(refused.body.retryAfter).toBeGreaterThan(55);
    expect(refused.body.retryAfter).toBeLessThanOrEqual(60);
    expect(await User.countDocuments()).toBe(10);

    expect((await signUp(12, '198.51.100.4')).status).toBe(201);

    // The minute is over: one more, then five minutes
    await AuthAttempt.updateMany({}, { $set: { waitUntil: new Date(Date.now() - 1) } });
    expect((await signUp(13)).status).toBe(201);
    const again = await signUp(14);
    expect(again.status).toBe(429);
    expect(again.body.retryAfter).toBeGreaterThan(290);
  }, 60000);

  it('does not count forms that were refused', async () => {
    for (let n = 0; n < 12; n++) expect((await signUp(n, '203.0.113.9', { password: 'weak' })).status).toBe(400);
    expect((await signUp(1, '203.0.113.9')).status).toBe(201);
  }, 30000);
});
