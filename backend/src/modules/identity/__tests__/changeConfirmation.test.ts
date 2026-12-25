import request from 'supertest';
import adminRoutes from '../../../routes/adminRoutes';
import authRoutes from '../../../routes/authRoutes';
import couponRoutes from '../../../routes/couponRoutes';
import User from '../../../models/User';
import { PASSWORD, signInAs, type Person } from '../../../__tests__/security/helpers';
import { generateAccessToken, generateChangeConfirmation, generateSecondStepTicket } from '../../../utils/jwt';
import { finishEnrolment, startEnrolment } from '../application/secondFactor';
import { endAllSessions } from '../application/sessions';
import { codeForStep, stepAt } from '../domain/totp';
import express from 'express';

process.env.FIELD_ENCRYPTION_KEY = 'fixture-key-for-tests-only-0123456789';
jest.mock('../../../services/emailService', () => ({ ...jest.requireActual('../../../services/emailService'), sendEmail: jest.fn(async () => undefined) }));

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/coupons', couponRoutes);

const session = (person: Person) => ({ Authorization: person.auth.Authorization });
const confirm = (person: Person, body: object) => request(app).post('/api/auth/confirm-change').set(session(person)).send(body);
const rename = (admin: Person, target: Person, confirmation?: string) =>
  request(app).patch(`/api/admin/users/${target.id}`).set({ ...session(admin), ...(confirmation ? { 'X-Change-Confirmation': confirmation } : {}) }).send({ name: 'Renamed' });
const nameOf = async (person: Person) => (await User.findById(person.id).lean())!.name;

describe('a change by an admin', () => {
  let admin: Person;
  let target: Person;
  beforeEach(async () => { admin = await signInAs({ role: 'admin', password: PASSWORD }); target = await signInAs({ name: 'Before' }); });

  it('does nothing until the admin confirms with the password', async () => {
    const refused = await rename(admin, target);
    expect([refused.status, refused.body.code, await nameOf(target)]).toEqual([403, 'CONFIRMATION_REQUIRED', 'Before']);

    const confirmed = await confirm(admin, { password: PASSWORD });
    expect([confirmed.status, confirmed.body.validForSeconds, confirmed.headers['cache-control']]).toEqual([200, 60, 'no-store']);
    expect((await rename(admin, target, confirmed.body.confirmation)).status).toBe(200);
    expect(await nameOf(target)).toBe('Renamed');
  });

  it('accepts a code of the app, once', async () => {
    const user = (await User.findById(admin.id))!;
    const { secret } = await startEnrolment(user);
    const now = stepAt(Date.now());
    await finishEnrolment(user, codeForStep(secret, now), {} as never);
    const code = codeForStep(secret, now + 1);
    expect((await confirm(admin, { code })).status).toBe(200);
    expect((await confirm(admin, { code })).body.code).toBe('INCORRECT_CODE');
  });

  it('says what is wrong, and makes guessing slow', async () => {
    const wrong = await confirm(admin, { password: 'Wr0ng!Password#1' });
    expect([wrong.status, wrong.body.code, wrong.body.field]).toEqual([400, 'INCORRECT_PASSWORD', 'password']);
    expect((await confirm(admin, {})).body.code).toBe('MISSING_FIELDS');
    for (let i = 0; i < 4; i += 1) await confirm(admin, { password: 'Wr0ng!Password#1' });
    const sixth = await confirm(admin, { password: 'Wr0ng!Password#1' });
    expect([sixth.status, sixth.body.retryAfter]).toEqual([429, 60]);
    expect((await confirm(admin, { password: PASSWORD })).status).toBe(429);
  });

  it('sends an admin without a password to the app', async () => {
    await User.updateOne({ _id: admin.id }, { $unset: { password: 1 }, $set: { provider: 'google' } });
    expect((await confirm(admin, { password: 'anything' })).body.code).toBe('NO_PASSWORD');
    expect((await rename(admin, target)).status).toBe(403);
  });

  it('takes nothing but a fresh confirmation of the same admin', async () => {
    const other = await signInAs({ role: 'admin' });
    for (const token of [generateChangeConfirmation(other.id), generateChangeConfirmation(admin.id, 3), generateAccessToken(admin.id, 0, true), generateSecondStepTicket(admin.id), 'x']) {
      expect((await rename(admin, target, token)).body.code).toBe('CONFIRMATION_REQUIRED');
    }
    const earlier = jest.spyOn(Date, 'now').mockReturnValue(Date.now() - 61_000);
    const old = generateChangeConfirmation(admin.id);
    earlier.mockRestore();
    expect((await rename(admin, target, old)).body.code).toBe('CONFIRMATION_REQUIRED');
    // A confirmation alone signs nobody in, and ends with the session.
    expect((await request(app).get('/api/admin/users').set({ Authorization: `Bearer ${generateChangeConfirmation(admin.id)}` })).status).toBe(401);
    await endAllSessions(admin.id, 'test');
    expect((await rename(admin, target, generateChangeConfirmation(admin.id))).status).toBe(401);
  });

  it('is asked for outside the admin address too, and not from other people', async () => {
    expect((await request(app).post('/api/coupons').set(session(admin)).send({})).body.code).toBe('CONFIRMATION_REQUIRED');
    expect((await request(app).get('/api/coupons').set(session(admin))).status).toBe(200);
    expect((await confirm(target, { password: PASSWORD })).status).toBe(403);
  });
});
