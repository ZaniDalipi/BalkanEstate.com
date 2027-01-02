import { User } from '../../users/models';
import { createTestUserInDb } from '../../../__tests__/setup';
import { generateAccessToken, generateRefreshToken } from '../infrastructure/jwt';
import { authenticateToken } from '../application/authenticateToken';
import { continueSession, endAllSessions, endSession, listSessions, maskIp, startSession } from '../application/sessions';

const DEVICE = { userAgent: 'Test browser', ipAddress: '192.0.2.7' };
const tokensOf = async (id: unknown) => (await User.findById(id).lean())!.refreshTokens ?? [];
const signIn = async () => {
  const user = await createTestUserInDb();
  return { user, pair: await startSession(user, DEVICE) };
};
/** As if the token had been exchanged a while ago. */
const age = (id: unknown) => User.updateOne({ _id: id }, { $set: { 'usedRefreshTokens.$[].usedAt': new Date(Date.now() - 10 * 60_000) } });

describe('sessions', () => {
  it('stores only a hash of the refresh token', async () => {
    const { user, pair } = await signIn();
    const [stored] = await tokensOf(user._id);
    expect(stored.token).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(pair.refreshToken);
  });

  it('gives a new token on every use and keeps one session', async () => {
    const { user, pair } = await signIn();
    const next = await continueSession(pair.refreshToken, DEVICE);
    expect(next!.refreshToken).not.toBe(pair.refreshToken);
    expect(await tokensOf(user._id)).toHaveLength(1);
    expect((await authenticateToken(next!.accessToken)).ok).toBe(true);
  });

  it('lets a second tab repeat the same token for a moment', async () => {
    const { pair } = await signIn();
    const both = await Promise.all([continueSession(pair.refreshToken, DEVICE), continueSession(pair.refreshToken, DEVICE)]);
    expect(both.every(Boolean)).toBe(true);
  });

  it('ends the sign-in when a used token comes back later, on every copy of it', async () => {
    const { user, pair } = await signIn();
    const thief = await continueSession(pair.refreshToken, DEVICE);
    await age(user._id);
    expect(await continueSession(pair.refreshToken, DEVICE)).toBeNull();
    expect(await continueSession(thief!.refreshToken, DEVICE)).toBeNull();
    expect(await authenticateToken(thief!.accessToken)).toEqual({ ok: false, code: 'SESSION_REVOKED' });
  });

  it('leaves the other devices signed in', async () => {
    const { user, pair } = await signIn();
    const other = await startSession((await User.findById(user._id))!, DEVICE);
    await continueSession(pair.refreshToken, DEVICE);
    await age(user._id);
    await continueSession(pair.refreshToken, DEVICE);
    expect(await continueSession(other.refreshToken, DEVICE)).not.toBeNull();
  });

  it('signs out one device, or all of them at once', async () => {
    const { user, pair } = await signIn();
    const other = await startSession((await User.findById(user._id))!, DEVICE);
    await endSession(String(user._id), pair.refreshToken);
    expect(await continueSession(pair.refreshToken)).toBeNull();
    expect((await authenticateToken(other.accessToken)).ok).toBe(true);

    await endAllSessions(String(user._id), 'test');
    expect(await authenticateToken(other.accessToken)).toEqual({ ok: false, code: 'SESSION_REVOKED' });
    expect(await continueSession(other.refreshToken)).toBeNull();
  });

  it('keeps at most ten sessions', async () => {
    const { user } = await signIn();
    for (let i = 0; i < 12; i += 1) await startSession((await User.findById(user._id))!, DEVICE);
    expect(await tokensOf(user._id)).toHaveLength(10);
  });

  it('refuses a refresh token as an access token, and the other way round', async () => {
    const { user, pair } = await signIn();
    await expect(authenticateToken(pair.refreshToken)).rejects.toThrow();
    expect(await continueSession(pair.accessToken)).toBeNull();
  });

  it('refuses a well-signed refresh token that was never stored', async () => {
    const { user } = await signIn();
    expect(await continueSession(generateRefreshToken(String(user._id)))).toBeNull();
  });

  it('refuses the token of an account that is gone', async () => {
    const { user } = await signIn();
    await User.deleteOne({ _id: user._id });
    expect(await authenticateToken(generateAccessToken(String(user._id)))).toEqual({ ok: false, code: 'USER_NOT_FOUND' });
  });

  it('shows devices without the full address', async () => {
    const { user } = await signIn();
    expect(await listSessions(String(user._id))).toEqual([expect.objectContaining({ ipAddress: '192.0.***.***', deviceInfo: 'Test browser' })]);
    expect(maskIp('2001:db8:1::1')).toBe('2001:db8:***');
  });
});
