import express from 'express';
import request from 'supertest';

const sendEmailVerification = jest.fn();
jest.mock('../services/emailService', () => ({
  __esModule: true, default: {}, sendEmail: jest.fn().mockResolvedValue(undefined), sendWelcomeEmail: jest.fn(),
  sendEmailVerification: (...args: unknown[]) => sendEmailVerification(...args),
}));

/* eslint-disable import/first */
import authRoutes from '../routes/authRoutes';
import User from '../models/User';
import { createSignupPayload } from './setup';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Signing up', () => {
  it('answers although the mail server never does, and the link works later', async () => {
    sendEmailVerification.mockReturnValue(new Promise(() => undefined));
    const res = await request(app).post('/api/auth/signup').send(createSignupPayload({ email: 'slow.mail@example.com' }));
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTruthy();

    const token = String(sendEmailVerification.mock.calls[0][0].verificationUrl).split('token=')[1];
    const verified = await request(app).post('/api/auth/verify-email').send({ token });
    expect(verified.status).toBe(200);
  }, 15000);

  it('answers when the mail is refused', async () => {
    sendEmailVerification.mockRejectedValue(new Error('refused'));
    const res = await request(app).post('/api/auth/signup').send(createSignupPayload({ email: 'refused.mail@example.com' }));
    expect(res.status).toBe(201);
    expect(await User.exists({ email: 'refused.mail@example.com', emailVerificationToken: { $exists: true } })).toBeTruthy();
  });
});
