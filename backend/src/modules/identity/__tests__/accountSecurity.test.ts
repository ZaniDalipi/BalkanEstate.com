import request from 'supertest';

const mails: { kind: string; email?: string; url?: string }[] = [];
jest.mock('../../../services/emailService', () => ({
  ...jest.requireActual('../../../services/emailService'),
  sendEmail: jest.fn(async (mail: { to: string }) => { mails.push({ kind: 'mail', email: mail.to }); }),
  sendPasswordResetEmail: jest.fn(async (mail: { email: string; resetUrl: string }) => { mails.push({ kind: 'reset', email: mail.email, url: mail.resetUrl }); }),
}));
jest.mock('../../../services/emailVerificationService', () => ({
  ...jest.requireActual('../../../services/emailVerificationService'),
  sendVerificationEmail: jest.fn(async (user: { email: string }) => { mails.push({ kind: 'verify', email: user.email }); }),
}));

import authRoutes from '../../../routes/authRoutes';
import User from '../../../models/User';
import AuthAttempt from '../infrastructure/models/AuthAttempt';
import { createSignupPayload } from '../../../__tests__/setup';
import { appWith, PASSWORD, signInAs } from '../../../__tests__/security/helpers';

const app = appWith('/api/auth', authRoutes);
const NEW_PASSWORD = 'An0ther!Fine#Secret';
const post = (path: string, body: object, auth: object = {}) =>
  request(app).post(`/api/auth${path}`).set(auth as Record<string, string>).send(body);
const login = (email: string, password: string) => post('/login', { email, password });
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

beforeEach(() => { mails.length = 0; });

describe('registration', () => {
  it('ignores privileges in the request', async () => {
    const res = await post('/signup', createSignupPayload({
      email: 'plain@example.com', role: 'super_admin', isEmailVerified: true, isSubscribed: true, licenseVerified: true,
      subscription: { tier: 'agency_owner', listingsLimit: 9999 }, activeListingsLimit: 9999, availableRoles: ['admin'],
    }));
    expect(res.status).toBe(201);
    const user = (await User.findOne({ email: 'plain@example.com' }).lean())!;
    expect(user).toMatchObject({ role: 'buyer', isEmailVerified: false });
    expect(user.isSubscribed).not.toBe(true);
    expect(user.subscription?.tier ?? 'free').toBe('free');
    expect(user.activeListingsLimit).toBeLessThan(100);
    expect(user.availableRoles ?? []).not.toContain('admin');
  });

  it('never verifies a licence by itself', async () => {
    await post('/signup', createSignupPayload({ email: 'agent@example.com', role: 'agent', licenseNumber: 'LIC-12345', licenseVerified: true }));
    expect((await User.findOne({ email: 'agent@example.com' }).lean())!.licenseVerified).not.toBe(true);
  });
});

describe('profile and role', () => {
  it('cannot raise privileges through the profile', async () => {
    const person = await signInAs();
    const res = await request(app).put('/api/auth/profile').set(person.auth)
      .send({ name: 'New Name', role: 'admin', isEmailVerified: false, subscription: { tier: 'pro' }, listingsCount: -50 });
    expect(res.status).toBe(200);
    expect(await User.findById(person.id).lean()).toMatchObject({ name: 'New Name', role: 'buyer', isEmailVerified: true });
  });

  it.each(['admin', 'super_admin', { $ne: 'buyer' }])('cannot switch to %j', async (role) => {
    const person = await signInAs();
    expect((await post('/switch-role', { role }, person.auth)).status).toBe(400);
    expect((await User.findById(person.id).lean())!.role).toBe('buyer');
  });
});

describe('sign-in', () => {
  it('answers the same for an unknown account and a wrong password', async () => {
    const person = await signInAs();
    const [wrong, unknown] = [await login(person.email, 'Wr0ng!Password#1'), await login('nobody@example.com', 'Wr0ng!Password#1')];
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('waits from the sixth failure on, for unknown accounts too, and the right password does not help', async () => {
    const person = await signInAs();
    for (const email of [person.email, 'ghost@example.com']) {
      for (let i = 0; i < 5; i += 1) expect((await login(email, 'Wr0ng!Password#1')).status).toBe(401);
      const sixth = await login(email, 'Wr0ng!Password#1');
      expect([sixth.status, sixth.body.code, sixth.body.retryAfter]).toEqual([429, 'RATE_LIMITED', 60]);
      const right = await login(email, PASSWORD);
      expect(right.status).toBe(429);
      expect(right.body.retryAfter).toBeGreaterThan(50);
    }
  });

  it('waits longer each time somebody goes on after a wait', async () => {
    const person = await signInAs();
    const waits: number[] = [];
    for (let i = 0; i < 12; i += 1) {
      const res = await login(person.email, 'Wr0ng!Password#1');
      if (res.status === 429) waits.push(res.body.retryAfter / 60);
      await AuthAttempt.updateMany({}, { $set: { waitUntil: new Date(0) } });
    }
    expect(waits).toEqual([1, 5, 10, 15, 30, 45, 45]);
    expect((await login(person.email, PASSWORD)).status).toBe(200);
  });

  it('does not accept a query in place of an address', async () => {
    await signInAs();
    const res = await post('/login', { email: { $gt: '' }, password: PASSWORD });
    expect(res.status).toBe(401);
  });

  it('gives the refresh token only as a cookie', async () => {
    const person = await signInAs();
    const res = await login(person.email, PASSWORD);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/refreshToken|"password"/);
    expect(String(res.headers['set-cookie'])).toMatch(/HttpOnly/i);
  });
});

describe('password reset', () => {
  const askFor = async (email: string) => { const res = await post('/forgot-password', { email }); await settle(); return res; };
  const tokenOf = () => new URL(mails.find((mail) => mail.kind === 'reset')!.url!).searchParams.get('token')!;

  it('answers the same whether or not the account exists, and mails only the owner', async () => {
    const person = await signInAs();
    const [known, unknown] = [await askFor(person.email), await askFor('nobody@example.com')];
    expect(unknown.body).toEqual(known.body);
    expect(mails.filter((mail) => mail.kind === 'reset')).toHaveLength(1);
  });

  it('stores the link as a hash, takes it once and ends every session', async () => {
    const person = await signInAs();
    await askFor(person.email);
    const token = tokenOf();
    expect((await User.findById(person.id).lean())!.resetPasswordToken).not.toBe(token);

    expect((await post('/reset-password', { token, newPassword: 'short' })).status).toBe(400);
    expect((await post('/reset-password', { token, newPassword: NEW_PASSWORD })).status).toBe(200);
    expect((await post('/reset-password', { token, newPassword: 'Y3t#Another!Secret' })).status).toBe(400);
    expect((await request(app).get('/api/auth/me').set(person.auth)).status).toBe(401);
    expect((await login(person.email, NEW_PASSWORD)).status).toBe(200);
  });

  it('lets only one of two simultaneous uses win', async () => {
    const person = await signInAs();
    await askFor(person.email);
    const token = tokenOf();
    const both = await Promise.all([NEW_PASSWORD, 'Y3t#Another!Secret'].map((newPassword) => post('/reset-password', { token, newPassword })));
    expect(both.map((res) => res.status).sort()).toEqual([200, 400]);
  });

  it('refuses an expired link', async () => {
    const person = await signInAs();
    await askFor(person.email);
    await User.updateOne({ _id: person.id }, { $set: { resetPasswordExpires: new Date(Date.now() - 1000) } });
    expect((await post('/reset-password', { token: tokenOf(), newPassword: NEW_PASSWORD })).status).toBe(400);
  });

  it('mails one link a minute', async () => {
    const person = await signInAs();
    await askFor(person.email);
    await askFor(person.email);
    expect(mails.filter((mail) => mail.kind === 'reset')).toHaveLength(1);
  });
});

describe('changing how one signs in', () => {
  it('ends every session after a new password', async () => {
    const person = await signInAs();
    expect((await post('/change-password', { currentPassword: 'Wr0ng!Password#1', newPassword: NEW_PASSWORD }, person.auth)).status).toBe(401);
    expect((await post('/change-password', { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }, person.auth)).status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(person.auth)).status).toBe(401);
  });

  it('asks for the password before the address changes', async () => {
    const person = await signInAs();
    const refused = await post('/change-email', { newEmail: 'moved@example.com' }, person.auth);
    expect(refused.body.code).toBe('INCORRECT_PASSWORD');
    expect((await User.findById(person.id).lean())!.email).toBe(person.email);

    expect((await post('/change-email', { newEmail: 'moved@example.com', password: PASSWORD }, person.auth)).status).toBe(200);
    expect(await User.findById(person.id).lean()).toMatchObject({ email: 'moved@example.com', isEmailVerified: false });
    expect(mails).toContainEqual(expect.objectContaining({ kind: 'verify', email: 'moved@example.com' }));
  });

  it('limits how often the password can be tried while signed in', async () => {
    const person = await signInAs();
    for (let i = 0; i < 12; i += 1) await post('/verify-password', { password: 'Wr0ng!Password#1' }, person.auth);
    expect((await post('/verify-password', { password: PASSWORD }, person.auth)).status).toBe(429);
  });
});
