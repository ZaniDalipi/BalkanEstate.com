/**
 * Who may call what, on the whole server: every endpoint behind `protect`
 * refuses a visitor, an expired token and a refresh token, and every admin
 * endpoint refuses an ordinary user. A new route is covered as soon as it is added.
 */
process.env.FRONTEND_DIST_PATH = '/nonexistent';
process.env.KEEP_TEST_DATA = 'true';
process.env.DISABLE_ADMIN_VPN_CHECK = 'true';

import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createMockUser, csrfHeaders } from '../../__tests__/setup';
import { recordMountPaths, routeTable } from './helpers/routeTable';

// The rate limiters would answer first after a few hundred calls; they have their own tests.
jest.mock('express-rate-limit', () => {
  const pass = () => (_req: unknown, _res: unknown, next: () => void) => next();
  return { ...jest.requireActual('express-rate-limit'), __esModule: true, default: pass, rateLimit: pass };
});

recordMountPaths();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createApp } = require('../composition/createApp') as typeof import('../composition/createApp');
const app = createApp();

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
interface Endpoint { method: Method; path: string; handlers: string[] }

const rows = routeTable(app);
/** Routers that put `protect` in front of everything below them. */
const guarded = rows.filter(r => r.startsWith('USE /api') && r.endsWith(': protect')).map(r => r.slice(4, -': protect'.length));
const endpoints: Endpoint[] = rows.filter(r => !r.startsWith('USE')).map(row => {
  const [, methods, path, handlers] = /^(\S+) (.+?): (.+)$/.exec(row)!;
  return { method: methods.split(',')[0].toLowerCase() as Method, path, handlers: handlers.split(' > ') };
});

const isGuarded = (e: Endpoint) => e.handlers.includes('protect');
const admin = endpoints.filter(e => e.path.startsWith('/api/admin/'));

const urlOf = (path: string) => path.replace(/[:*{]\w+\}?/g, '64b000000000000000000001');
const call = (e: Endpoint, token?: string) => {
  const req = request(app)[e.method](urlOf(e.path)).set(csrfHeaders);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};
/** Endpoints that did not answer `status`, listed so a failure names them all. */
const answeringOtherwise = async (list: Endpoint[], status: number, token?: string): Promise<string[]> => {
  const wrong: string[] = [];
  for (const e of list) {
    const res = await call(e, token);
    if (res.status !== status) wrong.push(`${e.method.toUpperCase()} ${e.path} → ${res.status}`);
  }
  return wrong;
};

const sign = (payload: object, options: jwt.SignOptions = {}) => jwt.sign(payload, process.env.JWT_SECRET!, options);
let userId: string;

beforeAll(async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { User } = require('../../modules/users/models') as typeof import('../../modules/users/models');
  userId = String((await User.create(createMockUser({ email: 'plain-user@example.com' })))._id);
});

describe('access control', () => {
  it('finds the endpoints to check', () => {
    expect(guarded).toEqual(expect.arrayContaining(['/api/admin', '/api/conversations', '/api/files']));
    expect(endpoints.filter(isGuarded).length).toBeGreaterThan(200);
    expect(admin.length).toBeGreaterThan(80);
  });

  it('refuses a visitor on every protected endpoint', async () => {
    expect(await answeringOtherwise(endpoints.filter(isGuarded), 401)).toEqual([]);
  });

  it('refuses a visitor on every admin endpoint', async () => {
    expect(await answeringOtherwise(admin, 401)).toEqual([]);
  });

  it('refuses an ordinary signed-in user on every admin endpoint', async () => {
    expect(await answeringOtherwise(admin, 403, sign({ id: userId, type: 'access' }))).toEqual([]);
  });

  it.each(['/api/admin/stats', '/api/auth/me', '/api/conversations'])('refuses expired, forged and refresh tokens on %s', async path => {
    const get = (token: string) => request(app).get(path).set('Authorization', `Bearer ${token}`);
    const expired = await get(sign({ id: userId, type: 'access' }, { expiresIn: -10 }));
    expect([expired.status, expired.body.code]).toEqual([401, 'TOKEN_EXPIRED']);
    const forged = await get(jwt.sign({ id: userId }, 'another-secret'));
    expect([forged.status, forged.body.code]).toEqual([401, 'INVALID_TOKEN']);
    const refresh = await get(sign({ id: userId, type: 'refresh' }));
    expect([refresh.status, refresh.body.code]).toEqual([401, 'INVALID_TOKEN_TYPE']);
  });
});
