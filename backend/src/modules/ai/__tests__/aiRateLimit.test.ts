import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';

/**
 * The hourly AI limit is per caller: per account when signed in, per IP
 * otherwise. The real routers run here (with their auth middleware); only the
 * handlers and the user lookup are stubbed, so no AI call or database is needed.
 * Loaded with NODE_ENV=production, where the limit is 60 an hour.
 */
process.env.SKIP_TEST_DB = 'true';

const ok = (_req: express.Request, res: express.Response) => { res.json({ ok: true }); };

jest.mock('../../users/infrastructure/models/User', () => ({
  __esModule: true,
  default: { findById: (id: string) => ({ select: async () => ({ id, _id: id }) }) },
}));
jest.mock('../presentation/aiController', () => ({
  generateDescription: ok, calculateDistances: ok, aiChat: ok,
  generateSearchName: ok, restyleRoom: ok, getRoomStyleUsage: ok,
}));
jest.mock('../presentation/neighborhoodInsightsController', () => ({
  getNeighborhoodInsights: ok, getUsageStats: ok,
}));
jest.mock('../../valuation/presentation/propertyValuationController', () => ({
  createValuationController: ok, getValuationController: ok,
  getValuationHistoryController: ok, getCityStatsController: ok,
}));

const LIMIT = 60;

/** A fresh app per test (so counters start at zero) mounted as in app/composition/registerRoutes.ts. */
function loadApp() {
  const app = express();
  app.set('trust proxy', 1);
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  jest.isolateModules(() => {
    app.use('/api/neighborhood-insights', require('../presentation/neighborhoodInsightsRoutes').default);
    app.use('/api/ai', require('../presentation/aiRoutes').default);
    app.use('/api/valuations', require('../../valuation/presentation/propertyValuationRoutes').default);
  });
  process.env.NODE_ENV = prev;
  return app;
}

type Caller = { user?: string; ip?: string };
type Route = readonly ['get' | 'post', string];

const CHAT: Route = ['post', '/api/ai/chat'];
const INSIGHTS: Route = ['post', '/api/neighborhood-insights'];
const VALUATION: Route = ['post', '/api/valuations'];

async function status(app: express.Express, [method, path]: Route, { user, ip = '203.0.113.7' }: Caller) {
  const req = request(app)[method](path).set('X-Forwarded-For', ip);
  if (user) req.set('Authorization', `Bearer ${jwt.sign({ id: user }, process.env.JWT_SECRET as string)}`);
  return (await req).status;
}

async function useUp(app: express.Express, route: Route, caller: Caller, times = LIMIT) {
  for (let i = 0; i < times; i++) {
    const got = await status(app, route, caller);
    if (got !== 200) throw new Error(`request ${i + 1} got ${got}`);
  }
}

describe('AI rate limit', () => {
  it.each([['chat', CHAT], ['neighbourhood insights', INSIGHTS], ['valuations', VALUATION]])(
    '%s: one user using up the limit does not block another user on the same IP',
    async (_name, route) => {
      const app = loadApp();
      await useUp(app, route, { user: 'alice' });
      expect(await status(app, route, { user: 'alice' })).toBe(429);
      expect(await status(app, route, { user: 'bob' })).toBe(200);
    },
  );

  it('follows the user across IPs and across all AI endpoints', async () => {
    const app = loadApp();
    await useUp(app, CHAT, { user: 'alice', ip: '203.0.113.1' }, 20);
    await useUp(app, INSIGHTS, { user: 'alice', ip: '203.0.113.2' }, 20);
    await useUp(app, VALUATION, { user: 'alice', ip: '203.0.113.3' }, 20);
    for (const route of [CHAT, INSIGHTS, VALUATION]) {
      expect(await status(app, route, { user: 'alice', ip: '203.0.113.4' })).toBe(429);
    }
  });

  it.each<[string, Route]>([
    ['POST /', VALUATION],
    ['GET /stats/:city/:country', ['get', '/api/valuations/stats/Tirana/Albania']],
    ['GET /:id', ['get', '/api/valuations/64b000000000000000000001']],
  ])('public valuation route %s is limited per IP for anonymous callers', async (_name, route) => {
    const app = loadApp();
    await useUp(app, route, { ip: '198.51.100.9' });
    expect(await status(app, route, { ip: '198.51.100.9' })).toBe(429);
    expect(await status(app, route, { ip: '198.51.100.10' })).toBe(200);
    // Signed in, the same address has its own allowance.
    expect(await status(app, route, { ip: '198.51.100.9', user: 'alice' })).toBe(200);
  });

  it('counts one IPv6 network as one anonymous caller', async () => {
    const app = loadApp();
    await useUp(app, VALUATION, { ip: '2001:db8:1:1::1' });
    expect(await status(app, VALUATION, { ip: '2001:db8:1:1::2' })).toBe(429);
    expect(await status(app, VALUATION, { ip: '2001:db8:2:1::1' })).toBe(200);
  });

  it('requests without a login cannot use up anyone else\'s allowance', async () => {
    const app = loadApp();
    for (let i = 0; i <= LIMIT; i++) expect(await status(app, CHAT, {})).toBe(401);
    expect(await status(app, CHAT, { user: 'alice' })).toBe(200);
    expect(await status(app, ['get', '/api/valuations/user/history'], {})).toBe(401);
  });
});
