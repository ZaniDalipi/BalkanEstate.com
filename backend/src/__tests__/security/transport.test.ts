/** Limits, headers, body sizes, CORS, CSRF and caching: what stands before every route. */
process.env.SKIP_TEST_DB = 'true';

import { readFileSync } from 'fs';
import path from 'path';
import express from 'express';
import request from 'supertest';
import { parseRateLimits, RATE_RULES, type RateRuleName } from '../../infrastructure/rateLimiting';
import { apiCache } from '../../middleware/cache';
import { csrfCookie, csrfValidation } from '../../middleware/csrf';
import { applyBodyParsers } from '../../middleware/security';
import { errorHandler } from '../../middleware/errorHandler';
import { EMBED_HOSTS } from '../../middleware/security/securityHeaders';

/** Loads modules as a production server would. */
const asProduction = <T>(load: () => T, env: Record<string, string> = {}): T => {
  const before = { ...process.env };
  Object.assign(process.env, { NODE_ENV: 'production' }, env);
  let loaded!: T;
  jest.isolateModules(() => { loaded = load(); });
  process.env = before;
  return loaded;
};

const ok: express.RequestHandler = (_req, res) => { res.json({ ok: true }); };

describe('rate limits', () => {
  const appFor = (name: RateRuleName, limits: string, handler = ok, user?: (req: express.Request) => string | undefined) => {
    const limiter = asProduction(() => (require('../../infrastructure/rateLimiting') as typeof import('../../infrastructure/rateLimiting')).limiterFor(name), { RATE_LIMITS: limits });
    const app = express();
    app.set('trust proxy', 1);
    app.use((req, _res, next) => { const id = user?.(req); if (id) req.user = { _id: id } as never; next(); });
    app.use(limiter);
    app.use(handler);
    return app;
  };
  const from = (ip: string) => ({ 'X-Forwarded-For': ip });

  it('answers 429 with a time to come back, and only to the visitor who overdid it', async () => {
    const app = appFor('agentRequest', 'agentRequest=2');
    for (let i = 0; i < 2; i += 1) expect((await request(app).post('/').set(from('203.0.113.1'))).status).toBe(200);
    const refused = await request(app).post('/').set(from('203.0.113.1'));
    expect(refused.status).toBe(429);
    expect(refused.body).toMatchObject({ success: false, code: 'RATE_LIMITED' });
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
    expect((await request(app).post('/').set(from('203.0.113.2'))).status).toBe(200);
  });

  it('counts an account over all its addresses, and two accounts behind one address apart', async () => {
    const app = appFor('message', 'message=1', ok, (req) => req.get('x-user'));
    const send = (user: string, ip: string) => request(app).post('/').set({ 'x-user': user, ...from(ip) });
    expect((await send('alice', '203.0.113.1')).status).toBe(200);
    expect((await send('alice', '203.0.113.9')).status).toBe(429);
    expect((await send('bob', '203.0.113.1')).status).toBe(200);
  });

  it('counts wrong passwords only, so people who sign in correctly are never locked out', async () => {
    const app = appFor('login', 'login=2', (req, res) => { res.status(req.get('x-wrong') ? 401 : 200).json({}); });
    const login = (wrong: boolean) => request(app).post('/').set(from('203.0.113.1')).set(wrong ? { 'x-wrong': '1' } : {});
    for (let i = 0; i < 6; i += 1) expect((await login(false)).status).toBe(200);
    await login(true);
    await login(true);
    expect((await login(true)).status).toBe(429);
  });

  it('lets people read their payments while limiting how often they pay', async () => {
    const app = appFor('payment', 'payment=1');
    expect((await request(app).post('/')).status).toBe(200);
    expect((await request(app).post('/')).status).toBe(429);
    expect((await request(app).get('/')).status).toBe(200);
  });

  it('leaves room to browse and to work in the admin panel', () => {
    expect(RATE_RULES.general.max).toBeGreaterThanOrEqual(3000);
    expect(RATE_RULES.admin.max).toBeGreaterThanOrEqual(1000);
  });

  it('takes other numbers from the environment, and ignores nonsense', () => {
    expect(parseRateLimits('login=50, upload=500')).toEqual({ login: 50, upload: 500 });
    expect(parseRateLimits('login=0,unknown=5,upload=-1,constructor=4,ai=many')).toEqual({});
    expect(parseRateLimits(undefined)).toEqual({});
  });
});

describe('headers', () => {
  const answer = () => {
    const security = asProduction(() => require('../../middleware/security') as typeof import('../../middleware/security'));
    const app = express();
    app.set('trust proxy', 1);
    security.applySecurityMiddleware(app);
    app.use(ok);
    return request(app).get('/').set('X-Forwarded-Proto', 'https');
  };

  it('are strict in production', async () => {
    const { headers } = await answer();
    expect(headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'strict-origin-when-cross-origin',
    });
    expect(headers['strict-transport-security']).toContain('max-age=31536000');
    expect(headers['permissions-policy']).toContain('camera=()');
    expect(headers['x-powered-by']).toBeUndefined();
    const policy = headers['content-security-policy'];
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toMatch(/script-src[^;]*'nonce-[^']+'/);
    expect(policy).not.toMatch(/script-src [^;]*'unsafe-(inline|eval)'/);
    for (const host of EMBED_HOSTS) expect(policy).toContain(`https://${host}`);
  });

  it('of the static website allow voice search and forbid being framed elsewhere', () => {
    const file = readFileSync(path.resolve(__dirname, '../../../../public/_headers'), 'utf8');
    expect(file).toContain('microphone=(self)');
    expect(file).toMatch(/Content-Security-Policy: .*frame-ancestors 'self'.*object-src 'none'.*base-uri 'self'/);
    expect(file).toContain('Strict-Transport-Security');
  });
});

describe('request bodies', () => {
  const app = express();
  applyBodyParsers(app);
  app.post(/.*/, ok);
  app.use(errorHandler);
  const send = (url: string, megabytes: number) => request(app).post(url).send({ text: 'a'.repeat(megabytes * 1024 * 1024) });

  it('are small, except where articles, units and feeds are sent', async () => {
    expect((await send('/api/properties', 2)).status).toBe(413);
    expect((await send('/api/administrators', 2)).status).toBe(413);
    expect((await send('/api/admin/articles', 2)).status).toBe(200);
    expect((await send('/api/listing-sources', 2)).status).toBe(200);
    expect((await send('/api/admin/articles', 11)).status).toBe(413);
  });
});

describe('other websites', () => {
  const appFor = (nodeEnv: string, extra = '') => {
    const corsConfig = asProduction(() => (require('../../middleware/security/cors') as typeof import('../../middleware/security/cors')).getCorsConfig(), { NODE_ENV: nodeEnv, ALLOWED_ORIGINS: extra });
    const app = express();
    app.use(corsConfig);
    app.use(ok);
    return app;
  };
  const allowed = async (app: express.Express, origin: string) =>
    (await request(app).get('/').set('Origin', origin)).headers['access-control-allow-origin'] === origin;

  it('may not read answers in production', async () => {
    const app = appFor('production', 'https://preview.balkanestateai.com');
    expect(await allowed(app, 'https://balkanestateai.com')).toBe(true);
    expect(await allowed(app, 'https://preview.balkanestateai.com')).toBe(true);
    for (const origin of ['https://balkanestateai.com.other.test', 'http://balkanestateai.com', 'http://localhost:3000', 'null']) {
      expect(await allowed(app, origin)).toBe(false);
    }
  });

  it('may not read answers in development because their name contains "localhost"', async () => {
    const app = appFor('development');
    expect(await allowed(app, 'http://localhost:3000')).toBe(true);
    expect(await allowed(app, 'https://localhost.other.test')).toBe(false);
  });

  it('cannot change anything with a visitor\'s cookie alone', async () => {
    const app = express();
    app.use('/api', csrfCookie, csrfValidation);
    app.use(ok);
    const token = 'a'.repeat(64);
    const cookie = `__csrf=${token}`;
    expect((await request(app).post('/api/favorites').set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).post('/api/favorites').set('Cookie', cookie).set('X-CSRF-Token', 'b'.repeat(64))).status).toBe(403);
    expect((await request(app).post('/api/favorites').set('Cookie', cookie).set('X-CSRF-Token', token)).status).toBe(200);
    expect((await request(app).get('/api/favorites')).status).toBe(200);
  });
});

describe('what a signed-in person reads', () => {
  const app = express();
  app.use('/api', apiCache);
  app.use(ok);
  const cacheControl = async (url: string, signedIn: boolean) =>
    (await request(app).get(url).set(signedIn ? { Authorization: 'Bearer x' } : {})).headers['cache-control'];

  it('is not kept by the browser or a proxy', async () => {
    for (const url of ['/api/conversations', '/api/leads', '/api/admin/users', '/api/payments/history', '/api/properties/my/listings']) {
      expect(await cacheControl(url, true)).toBe('private, no-store');
    }
  });

  it('does not change what visitors may keep', async () => {
    expect(await cacheControl('/api/properties', false)).toMatch(/max-age/);
  });
});
