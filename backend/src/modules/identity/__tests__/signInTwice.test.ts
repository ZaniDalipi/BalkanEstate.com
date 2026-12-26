/**
 * Two sign-ins of one account at the very same moment: two tabs, a double
 * click, a phone and a laptop. Regression: both wrote the whole sign-in history
 * back, the second one clashed and was answered with a server error.
 */
import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { PASSWORD, signInAs } from '../../../__tests__/security/helpers';
import User from '../../../models/User';
import authRoutes from '../../../routes/authRoutes';
import { generateSecondStepTicket } from '../../../utils/jwt';
import { codeForStep, stepAt } from '../domain/totp';

jest.mock('../../../services/emailService', () => ({
  ...jest.requireActual('../../../services/emailService'),
  sendEmail: jest.fn(async () => undefined),
}));

process.env.FIELD_ENCRYPTION_KEY = 'fixture-key-for-tests-only-0123456789';

const app = express();
app.use(express.json(), cookieParser());
app.use('/api/auth', authRoutes);

const AT_ONCE = 5;
const post = (path: string, body: object) => request(app).post(`/api/auth/${path}`).send(body);
const atOnce = (send: (n: number) => request.Test) => Promise.all(Array.from({ length: AT_ONCE }, (_, n) => send(n)));
const historyOf = async (id: string) => (await User.findById(id).lean())!.loginHistory!;

describe('signing in several times at once', () => {
  it('signs every one in, and writes every one down', async () => {
    const { id, email } = await signInAs();
    const answers = await atOnce(() => post('login', { email, password: PASSWORD }));

    expect(answers.map((answer) => answer.status)).toEqual(Array(AT_ONCE).fill(200));
    expect(new Set(answers.map((answer) => String(answer.headers['set-cookie']))).size).toBe(AT_ONCE);
    expect((await historyOf(id)).map((entry) => entry.success)).toEqual(Array(AT_ONCE).fill(true));
    expect((await User.findById(id).lean())!.refreshTokens).toHaveLength(AT_ONCE);
  });

  it('refuses every wrong password, writes them down, and still makes the account wait', async () => {
    const { id, email } = await signInAs();
    const answers = await atOnce((n) => post('login', { email, password: `Wrong-${n}-Password!` }));

    // 429 is the wait that starts after too many, never a server error
    for (const { status } of answers) expect([401, 429]).toContain(status);
    const history = await historyOf(id);
    expect(history).toHaveLength(AT_ONCE);
    for (const entry of history) expect(entry).toMatchObject({ success: false, failureReason: 'Invalid password' });

    await post('login', { email, password: 'Wrong-again-Password!' });
    expect((await post('login', { email, password: PASSWORD })).status).toBe(429);
  });

  it('keeps the last 100, newest last', async () => {
    const { id, email } = await signInAs();
    const old = Array.from({ length: 100 }, (_, n) => ({ timestamp: new Date(n), success: false, userAgent: `old-${n}` }));
    await User.updateOne({ _id: id }, { $set: { loginHistory: old } });
    await post('login', { email, password: PASSWORD });

    const history = await historyOf(id);
    expect(history).toHaveLength(100);
    expect(history[0].userAgent).toBe('old-1');
    expect(history[99].success).toBe(true);
  });

  it('never answers an admin\'s second step with a server error either', async () => {
    const { id, email } = await signInAs({ role: 'admin', availableRoles: ['admin'] });
    const { ticket } = (await post('login', { email, password: PASSWORD })).body.secondStep;
    const { secret } = (await post('two-step/setup', { ticket })).body;
    const { recoveryCodes } = (await post('two-step/confirm', { ticket, code: codeForStep(secret, stepAt(Date.now())) })).body;

    // Different recovery codes, so that every one of them is right
    const answers = await atOnce((n) => post('two-step/verify', { ticket: generateSecondStepTicket(id, 0), code: recoveryCodes[n] }));
    // Codes are tried one after the other on purpose: who comes in between is asked to try again
    for (const { status } of answers) expect([200, 429]).toContain(status);
    const signedIn = answers.filter((answer) => answer.status === 200).length;
    expect(signedIn).toBeGreaterThan(0);
    expect(await historyOf(id)).toHaveLength(signedIn + 1);
  });
});
