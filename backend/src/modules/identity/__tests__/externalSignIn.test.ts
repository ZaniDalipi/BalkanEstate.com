import cookieParser from 'cookie-parser';
import express from 'express';
import passport from 'passport';
import request from 'supertest';

process.env.GOOGLE_CLIENT_ID = 'fixture-id';
process.env.GOOGLE_CLIENT_SECRET = 'fixture-value';
process.env.FRONTEND_URL = 'http://localhost:3000';

jest.mock('../../../services/emailService', () => ({ ...jest.requireActual('../../../services/emailService'), sendEmail: jest.fn(async () => undefined) }));

import { PASSWORD } from '../../../__tests__/security/helpers';
import PushSubscription from '../../../models/PushSubscription';
import User from '../../../models/User';
import { signInWithProvider, type ExternalProfile } from '../application/externalSignIn';
import { continueSession, startSession } from '../application/sessions';
import { createOneTimeToken } from '../infrastructure/oneTimeToken';
import { isSameState } from '../presentation/oauthState';

const app = express();
app.use(express.json(), cookieParser());
// Loaded here: the Google sign-in only exists when its settings do.
// eslint-disable-next-line @typescript-eslint/no-require-imports
app.use('/api/auth', require('../../../routes/authRoutes').default);

const EMAIL = 'victim@example.test';
const google = (overrides: Partial<ExternalProfile> = {}): ExternalProfile => ({
  provider: 'google', id: 'g-victim', email: EMAIL, isEmailVerified: true, name: 'Vera Victim', ...overrides,
});
const account = (overrides: Record<string, unknown> = {}) =>
  User.create({ email: EMAIL, name: 'Trap', password: PASSWORD, role: 'buyer', availableRoles: ['buyer'], isEmailVerified: false, ...overrides });
const login = (password = PASSWORD) => request(app).post('/api/auth/login').send({ email: EMAIL, password });

describe('an account somebody else prepared with the same address', () => {
  it('goes to the person who proves the address, and the old ways in stop working', async () => {
    const trap = await account();
    const reset = createOneTimeToken();
    await User.updateOne({ _id: trap._id }, { $set: { resetPasswordToken: reset.hash, resetPasswordExpires: new Date(Date.now() + 60_000) } });
    const session = await startSession((await User.findById(trap._id))!);
    await PushSubscription.create({ userId: trap._id, endpoint: 'https://push.example.test/1', keys: { p256dh: 'fixture', auth: 'fixture' } });
    expect((await login()).status).toBe(200);

    const result = await signInWithProvider(google());
    expect(result).toMatchObject({ ok: true, user: { email: EMAIL, provider: 'google', isEmailVerified: true } });

    expect((await login()).status).toBe(401);
    expect(await continueSession(session.refreshToken)).toBeNull();
    expect((await request(app).get('/api/auth/me').set({ Authorization: `Bearer ${session.accessToken}` })).status).toBe(401);
    expect((await request(app).post('/api/auth/reset-password').send({ token: reset.token, newPassword: 'N3w!Fixture-Zebra' })).status).toBe(400);
    expect(await PushSubscription.countDocuments({ userId: trap._id })).toBe(0);
    expect(await User.countDocuments({ email: EMAIL })).toBe(1);
  });

  it('also loses a Google link of its maker', async () => {
    await account({ password: undefined, provider: 'google', providerId: 'g-attacker' });
    await signInWithProvider(google());
    const attacker = await signInWithProvider(google({ id: 'g-attacker', email: 'attacker@example.test' }));
    expect(attacker).toMatchObject({ ok: true, user: { email: 'attacker@example.test' } });
  });

  it('is cleaned the same way when the owner resets the password by mail', async () => {
    const trap = await account({ provider: 'google', providerId: 'g-attacker' });
    const reset = createOneTimeToken();
    await User.updateOne({ _id: trap._id }, { $set: { resetPasswordToken: reset.hash, resetPasswordExpires: new Date(Date.now() + 60_000) } });
    expect((await request(app).post('/api/auth/reset-password').send({ token: reset.token, newPassword: 'N3w!Fixture-Zebra' })).status).toBe(200);

    const after = (await User.findById(trap._id).lean())!;
    expect([after.provider, after.providerId, after.isEmailVerified]).toEqual(['local', undefined, true]);
    const attacker = await signInWithProvider(google({ id: 'g-attacker', email: 'attacker@example.test' }));
    expect(attacker.ok && String(attacker.user._id)).not.toBe(String(trap._id));
    // The owner's own Google sign-in now joins and leaves the new password alone.
    await signInWithProvider(google());
    expect((await login('N3w!Fixture-Zebra')).status).toBe(200);
  });
});

describe('everybody else', () => {
  it('keeps the password of a confirmed account', async () => {
    const own = await account({ isEmailVerified: true });
    const result = await signInWithProvider(google({ email: EMAIL.toUpperCase() }));
    expect(result.ok && String(result.user._id)).toBe(String(own._id));
    expect((await login()).status).toBe(200);
  });

  it('gets one new account, and the same one next time', async () => {
    const first = await signInWithProvider(google());
    const again = await signInWithProvider(google({ email: undefined, isEmailVerified: false }));
    expect(first).toMatchObject({ ok: true, user: { name: 'Vera Victim', role: 'buyer', isEmailVerified: true } });
    expect(again.ok && first.ok && String(again.user._id) === String(first.user._id)).toBe(true);
  });

  it.each([[{ isEmailVerified: false }], [{ email: undefined }], [{ email: ' ' }]])('is refused without a proven address: %j', async (missing) => {
    const own = await account({ isEmailVerified: true });
    expect(await signInWithProvider(google(missing))).toEqual({ ok: false, reason: 'EMAIL_NOT_VERIFIED' });
    expect((await User.findById(own._id).lean())!.providerId).toBeUndefined();
    expect(await User.countDocuments()).toBe(1);
  });
});

describe('the way to Google and back', () => {
  const FAILED = 'http://localhost:3000/auth/callback?error=google_auth_failed';
  let answer: object;
  beforeAll(() => {
    // Google itself is played by these two functions.
    const strategy = (passport as unknown as { _strategy(name: string): { _oauth2: Record<string, unknown>; userProfile: unknown } })._strategy('google');
    strategy._oauth2.getOAuthAccessToken = (_code: string, _params: object, done: (error: null, token: string, refresh: string, params: object) => void) => done(null, 'fixture', 'fixture', {});
    strategy.userProfile = (_token: string, done: (error: null, profile: object) => void) => done(null, answer);
  });
  beforeEach(() => { answer = { id: 'g-victim', displayName: 'Vera', emails: [{ value: EMAIL, verified: true }] }; });

  const start = async () => {
    const res = await request(app).get('/api/auth/google');
    const cookie = String(res.headers['set-cookie']);
    return { cookie, kept: cookie.split(';')[0], state: new URL(res.headers.location).searchParams.get('state')! };
  };
  const back = (state: string | undefined, cookie = '') =>
    request(app).get('/api/auth/google/callback').query({ code: 'fixture', ...(state === undefined ? {} : { state }) }).set('Cookie', cookie);

  it('signs in when the answer belongs to this browser', async () => {
    const { cookie, kept, state } = await start();
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(state).toHaveLength(64);
    const res = await back(state, kept);
    expect(res.headers.location).toMatch(/^http:\/\/localhost:3000\/auth\/callback#token=/);
    expect(String(res.headers['set-cookie'])).toContain('balkan_oauth_state=;');
  });

  it('refuses an answer from somewhere else', async () => {
    const { kept, state } = await start();
    const other = await start();
    for (const res of [await back(state), await back(undefined, kept), await back(other.state, kept), await back('x', kept)]) expect(res.headers.location).toBe(FAILED);
    expect(await User.countDocuments()).toBe(0);
  });

  it('says that it failed when Google does not vouch for the address', async () => {
    answer = { id: 'g-victim', displayName: 'Vera', emails: [{ value: EMAIL, verified: false }] };
    const { kept, state } = await start();
    expect((await back(state, kept)).headers.location).toBe(FAILED);
  });

  it('still asks an admin for the second step', async () => {
    await account({ isEmailVerified: true, role: 'admin', availableRoles: ['admin'] });
    const { kept, state } = await start();
    const { location } = (await back(state, kept)).headers;
    expect(location).toContain('#secondStep=');
    expect(location).not.toContain('token=');
  });

  it('compares only complete values', () => {
    const value = 'a'.repeat(64);
    expect(isSameState(value, value)).toBe(true);
    for (const wrong of ['', undefined, ['a'], 'a'.repeat(63), 'é'.repeat(64)]) expect(isSameState(value, wrong)).toBe(false);
    expect(isSameState('', '')).toBe(false);
  });
});
