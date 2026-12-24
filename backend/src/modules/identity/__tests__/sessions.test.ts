/** Refresh tokens: each works once, and signing out ends them. */
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import request from 'supertest';
import { createApp } from '../../../app/composition/createApp';
import { csrfHeaders, getAuthToken, readRefreshCookie } from '../../../__tests__/setup';
import { User } from '../../users/models';

jest.mock('../../../modules/notifications', () => ({
  ...jest.requireActual('../../../modules/notifications'),
  sendEmailVerification: jest.fn(async () => undefined),
}));

const app = createApp();
const refresh = (token: string) => request(app).post('/api/auth/refresh-token').set('Cookie', `balkan_rt=${encodeURIComponent(token)}`).send({});

describe('refresh tokens', () => {
  it('gives a new token each time and refuses one that was already used', async () => {
    const { refreshToken } = await getAuthToken(app, { email: 'rotate@example.com' });
    const first = await refresh(refreshToken!);
    expect(first.status).toBe(200);
    const next = readRefreshCookie(first)!.token;
    expect(next).not.toBe(refreshToken);

    expect((await refresh(refreshToken!)).status).toBe(401);
    expect((await refresh(next)).status).toBe(200);
  });

  it('refuses a token whose time is up, even with a valid signature', async () => {
    const { refreshToken } = await getAuthToken(app, { email: 'old@example.com' });
    await User.updateOne({ email: 'old@example.com' }, { $set: { 'refreshTokens.$[].expiresAt': new Date(Date.now() - 1000) } });
    expect((await refresh(refreshToken!)).status).toBe(401);
  });

  it('refuses every token after signing out of all devices', async () => {
    const { refreshToken, accessToken } = await getAuthToken(app, { email: 'everywhere@example.com' });
    const out = await request(app).post('/api/auth/logout-all').set({ ...csrfHeaders, Authorization: `Bearer ${accessToken}` }).send({});
    expect(out.status).toBe(200);
    expect((await refresh(refreshToken!)).status).toBe(401);
  });

  it('refuses an access token in place of a refresh token', async () => {
    const { accessToken } = await getAuthToken(app, { email: 'swap@example.com' });
    expect((await refresh(accessToken)).status).toBe(401);
  });

  it('stores only a hash of the token', async () => {
    const { refreshToken } = await getAuthToken(app, { email: 'hash@example.com' });
    const user = await User.findOne({ email: 'hash@example.com' }).select('+refreshTokens').lean();
    expect(user!.refreshTokens).toHaveLength(1);
    expect(user!.refreshTokens![0].token).not.toBe(refreshToken);
  });
});
