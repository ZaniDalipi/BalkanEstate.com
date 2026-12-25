import request from 'supertest';

const mails: { to: string; text: string }[] = [];
jest.mock('../../../services/emailService', () => ({
  ...jest.requireActual('../../../services/emailService'),
  sendEmail: jest.fn(async (mail: { to: string; text: string }) => { mails.push(mail); }),
}));

import adminRoutes from '../../../routes/adminRoutes';
import authRoutes from '../../../routes/authRoutes';
import { oauthCallback } from '../../../controllers/authController';
import User from '../../../models/User';
import { PASSWORD, signInAs } from '../../../__tests__/security/helpers';
import { generateAccessToken, generateSecondStepTicket } from '../../../utils/jwt';
import express from 'express';
import cookieParser from 'cookie-parser';
import { codeForStep, stepAt } from '../domain/totp';
import AuthAttempt from '../infrastructure/models/AuthAttempt';
import SecondFactor from '../infrastructure/models/SecondFactor';
import { authenticateToken } from '../application/authenticateToken';
import { continueSession, startSession } from '../application/sessions';
import { createOneTimeToken } from '../infrastructure/oneTimeToken';

process.env.FIELD_ENCRYPTION_KEY = 'fixture-key-for-tests-only-0123456789';

const app = express();
app.use(express.json(), cookieParser());
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

const post = (path: string, body: object, auth: Record<string, string> = {}) => request(app).post(`/api/auth/${path}`).set(auth).send(body);
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const codeNow = (secret: string, ahead = 0) => codeForStep(secret, stepAt(Date.now()) + ahead);
const cookieOf = (res: request.Response) => String(res.headers['set-cookie'] ?? '');

const makeAdmin = async (role = 'admin') => {
  const person = await signInAs({ role, availableRoles: [role] });
  const login = async () => (await post('login', { email: person.email, password: PASSWORD })).body.secondStep as { mode: string; ticket: string };
  return { ...person, login };
};

/** An admin with a connected app. The code used for it is spent, so the next one is a step ahead. */
const connected = async (role = 'admin') => {
  const admin = await makeAdmin(role);
  const { ticket } = await admin.login();
  const { secret } = (await post('two-step/setup', { ticket })).body;
  const done = await post('two-step/confirm', { ticket, code: codeNow(secret) });
  return { ...admin, secret: secret as string, done, recoveryCodes: done.body.recoveryCodes as string[], signedIn: bearer(done.body.accessToken) };
};

beforeEach(() => { mails.length = 0; });

describe('the first sign-in of an admin', () => {
  it('gives a ticket and no session', async () => {
    const admin = await makeAdmin();
    const res = await post('login', { email: admin.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(Object.keys(res.body)).toEqual(['secondStep']);
    expect(res.body.secondStep.mode).toBe('setup');
    expect(cookieOf(res)).toBe('');
    expect((await User.findById(admin.id).lean())!.refreshTokens).toHaveLength(0);
  });

  it('connects an app, shows recovery codes and signs in', async () => {
    const { done, id, recoveryCodes, signedIn, secret } = await connected();
    expect(done.status).toBe(200);
    expect(recoveryCodes).toHaveLength(10);
    expect(done.body.user.role).toBe('admin');
    expect(cookieOf(done)).toContain('HttpOnly');
    expect((await request(app).get('/api/admin/config').set(signedIn)).status).toBe(200);

    const stored = JSON.stringify(await SecondFactor.findOne({ userId: id }).lean());
    expect(stored).not.toContain(secret);
    expect(stored).not.toContain(recoveryCodes[0]);
    expect(mails.map(({ text }) => text).join()).toContain('was set up');
    expect((await User.findById(id).lean())!.loginHistory).toMatchObject([{ success: true }]);
  });

  it('does not connect with a wrong code', async () => {
    const admin = await makeAdmin();
    const { ticket } = await admin.login();
    await post('two-step/setup', { ticket });
    const res = await post('two-step/confirm', { ticket, code: '000000' });
    expect([res.status, res.body.code, res.body.field]).toEqual([400, 'INCORRECT_CODE', 'code']);
    expect((await admin.login()).mode).toBe('setup');
  });

  it('makes a new secret each time, so one seen earlier is worthless', async () => {
    const admin = await makeAdmin();
    const { ticket } = await admin.login();
    const early = (await post('two-step/setup', { ticket })).body.secret;
    const late = (await post('two-step/setup', { ticket })).body.secret;
    expect((await post('two-step/confirm', { ticket, code: codeNow(early) })).status).toBe(400);
    expect((await post('two-step/confirm', { ticket, code: codeNow(late) })).status).toBe(200);
  });
});

describe('later sign-ins', () => {
  it('ask for a code, and each code works once', async () => {
    const admin = await connected();
    const { mode, ticket } = await admin.login();
    expect(mode).toBe('code');
    expect((await post('two-step/verify', { ticket, code: codeNow(admin.secret) })).status).toBe(400); // spent when connecting
    const code = codeNow(admin.secret, 1);
    const res = await post('two-step/verify', { ticket, code: `${code.slice(0, 3)} ${code.slice(3)}` });
    expect(res.status).toBe(200);
    expect((await request(app).get('/api/admin/config').set(bearer(res.body.accessToken))).status).toBe(200);
    expect((await post('two-step/verify', { ticket, code })).status).toBe(400);
  });

  it('take a recovery code once, and tell the owner', async () => {
    const admin = await connected();
    const { ticket } = await admin.login();
    expect((await post('two-step/verify', { ticket, code: admin.recoveryCodes[3].toLowerCase() })).status).toBe(200);
    expect((await post('two-step/verify', { ticket, code: admin.recoveryCodes[3] })).status).toBe(400);
    expect((await request(app).get('/api/auth/two-step').set(admin.signedIn)).body).toMatchObject({ enabled: true, recoveryCodesLeft: 9 });
    expect(mails.map(({ text }) => text).join()).toContain('recovery code was used');
  });

  it('cannot start a new setup with the password alone', async () => {
    const admin = await connected();
    const { ticket } = await admin.login();
    expect((await post('two-step/setup', { ticket })).body.code).toBe('SECOND_STEP_ALREADY_SET_UP');
    expect((await post('two-step/confirm', { ticket, code: codeNow(admin.secret, 1) })).status).toBe(409);
  });

  it('lock from the sixth wrong code on, for the right one too', async () => {
    const admin = await connected();
    const { ticket } = await admin.login();
    for (let i = 0; i < 5; i += 1) expect((await post('two-step/verify', { ticket, code: '000000' })).status).toBe(400);
    const sixth = await post('two-step/verify', { ticket, code: '000000' });
    expect([sixth.status, sixth.body.retryAfter]).toEqual([429, 60]);
    expect((await post('two-step/verify', { ticket, code: codeNow(admin.secret, 1) })).status).toBe(429);
    await AuthAttempt.updateMany({}, { $set: { waitUntil: new Date(0) } });
    expect((await post('two-step/verify', { ticket, code: codeNow(admin.secret, 1) })).status).toBe(200);
  });

  it('do not judge more codes when many arrive at once', async () => {
    const admin = await connected();
    const { ticket } = await admin.login();
    const answers = await Promise.all(Array.from({ length: 25 }, (_, i) => post('two-step/verify', { ticket, code: String(i).padStart(6, '0') })));
    expect(answers.filter(({ status }) => status === 400).length).toBeLessThanOrEqual(5);
    expect(answers.every(({ status }) => status === 400 || status === 429)).toBe(true);
  });
});

describe('the ticket', () => {
  it('opens nothing but the second step', async () => {
    const admin = await connected();
    const { ticket } = await admin.login();
    expect((await request(app).get('/api/auth/me').set(bearer(ticket))).status).toBe(401);
    expect((await request(app).get('/api/admin/config').set(bearer(ticket))).status).toBe(401);
    expect(await continueSession(ticket)).toBeNull();
  });

  it('cannot be an access token, a made-up text, or belong to somebody who is no admin', async () => {
    const admin = await connected();
    const buyer = await signInAs();
    for (const ticket of [generateAccessToken(admin.id, 0, true), 'made-up', undefined, { $ne: null }, generateSecondStepTicket(buyer.id)]) {
      const res = await post('two-step/verify', { ticket, code: codeNow(admin.secret, 1) });
      expect([res.status, res.body.code]).toEqual([401, 'SECOND_STEP_EXPIRED']);
    }
  });

  it('ends when the sessions of the account are ended', async () => {
    const admin = await connected();
    const { ticket } = await admin.login();
    await User.updateOne({ _id: admin.id }, { $inc: { sessionVersion: 1 } });
    expect((await post('two-step/verify', { ticket, code: codeNow(admin.secret, 1) })).status).toBe(401);
  });
});

describe('an admin session without the second step', () => {
  it('is refused everywhere, and cannot be started or renewed', async () => {
    const { id } = await makeAdmin('super_admin');
    const token = generateAccessToken(id);
    expect(await authenticateToken(token)).toEqual({ ok: false, code: 'SECOND_STEP_REQUIRED' });
    expect((await request(app).get('/api/admin/config').set(bearer(token))).body.code).toBe('SECOND_STEP_REQUIRED');
    await expect(startSession((await User.findById(id))!)).rejects.toThrow('second step');
  });

  it('ends for somebody who is made an admin, until they sign in again', async () => {
    const user = (await User.findById((await signInAs()).id))!;
    const pair = await startSession(user);
    await User.updateOne({ _id: user._id }, { $set: { role: 'admin' } });
    expect((await authenticateToken(pair.accessToken)).ok).toBe(false);
    expect(await continueSession(pair.refreshToken)).toBeNull();
  });

  it('stays a session with the second step when it is renewed', async () => {
    const admin = await connected();
    const cookie = /balkan_rt=([^;]+)/.exec(cookieOf(admin.done))!;
    const next = await continueSession(decodeURIComponent(cookie[1]));
    expect((await authenticateToken(next!.accessToken)).ok).toBe(true);
  });
});

describe('the other ways in', () => {
  it('Google and Apple lead to the second step too', async () => {
    const admin = await makeAdmin();
    const redirect = jest.fn();
    await oauthCallback({ user: await User.findById(admin.id), headers: {} } as never, { redirect, cookie: jest.fn() } as never);
    const target = new URL(redirect.mock.calls[0][0]);
    const behind = new URLSearchParams(target.hash.slice(1));
    expect([target.search, behind.get('mode'), behind.has('token')]).toEqual(['', 'setup', false]);
    expect((await post('two-step/setup', { ticket: behind.get('secondStep') })).status).toBe(200);
  });

  it('so do a password reset and a confirmed email address', async () => {
    const admin = await connected();
    const reset = createOneTimeToken();
    await User.updateOne({ _id: admin.id }, { $set: { resetPasswordToken: reset.hash, resetPasswordExpires: new Date(Date.now() + 60_000) } });
    const res = await post('reset-password', { token: reset.token, newPassword: 'An0ther!Fine#Secret' });
    expect([res.status, res.body.secondStep?.mode, res.body.accessToken, cookieOf(res)]).toEqual([200, 'code', undefined, '']);

    const mail = createOneTimeToken();
    await User.updateOne({ _id: admin.id }, { $set: { isEmailVerified: false, emailVerificationToken: mail.hash, emailVerificationExpires: new Date(Date.now() + 60_000) } });
    const verified = await post('verify-email', { token: mail.token });
    expect([verified.status, verified.body.secondStep?.mode, verified.body.accessToken]).toEqual([200, 'code', undefined]);
  });

  it('everybody else signs in as before', async () => {
    const buyer = await signInAs();
    const res = await post('login', { email: buyer.email, password: PASSWORD });
    expect([res.status, typeof res.body.accessToken, res.body.secondStep]).toEqual([200, 'string', undefined]);
    expect((await request(app).get('/api/auth/two-step').set(buyer.auth)).status).toBe(403);
  });
});

describe('looking after it', () => {
  it('gives new recovery codes for a code, and the old ones stop working', async () => {
    const admin = await connected();
    expect((await post('two-step/recovery-codes', { code: '000000' }, admin.signedIn)).status).toBe(400);
    const res = await post('two-step/recovery-codes', { code: codeNow(admin.secret, 1) }, admin.signedIn);
    expect(res.body.recoveryCodes).toHaveLength(10);
    const { ticket } = await admin.login();
    expect((await post('two-step/verify', { ticket, code: admin.recoveryCodes[0] })).status).toBe(400);
    expect((await post('two-step/verify', { ticket, code: res.body.recoveryCodes[0] })).status).toBe(200);
  });

  it('moves to a new phone only with a code, and signs out everywhere', async () => {
    const admin = await connected();
    expect((await post('two-step/replace', { code: '000000' }, admin.signedIn)).status).toBe(400);
    expect((await post('two-step/replace', { code: admin.recoveryCodes[0] }, admin.signedIn)).body).toEqual({ removed: true });
    expect((await request(app).get('/api/auth/me').set(admin.signedIn)).status).toBe(401);
    expect((await admin.login()).mode).toBe('setup');
  });

  it('is reset by a super admin with their own code, and by nobody else', async () => {
    const [admin, colleague, chief] = [await connected(), await connected(), await connected('super_admin')];
    const reset = (by: { signedIn: Record<string, string> }, id: string, code: string) => request(app).post(`/api/admin/users/${id}/two-step/reset`).set(by.signedIn).send({ code });
    expect((await reset(colleague, admin.id, codeNow(colleague.secret, 1))).status).toBe(403);
    expect((await reset(chief, chief.id, codeNow(chief.secret, 1))).status).toBe(403);
    expect((await reset(chief, admin.id, codeNow(admin.secret, 1))).status).toBe(400);
    expect((await request(app).get(`/api/admin/users/${admin.id}/two-step`).set(chief.signedIn)).body).toEqual({ enabled: true, mayReset: true });
    expect((await reset(chief, admin.id, codeNow(chief.secret, 1))).status).toBe(200);
    expect((await request(app).get('/api/admin/config').set(admin.signedIn)).status).toBe(401);
    expect((await admin.login()).mode).toBe('setup');
    expect((await request(app).get('/api/admin/config').set(chief.signedIn)).status).toBe(200);
  });
});
