import express from 'express';
import request from 'supertest';

/**
 * The general /api limiter must leave room for normal use: exploring the map
 * fires a burst of requests on every pan and zoom. It only exists to stop
 * scrapers. Loaded with NODE_ENV=production, where it is active.
 */
function loadLimiter() {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  let mod!: typeof import('../infrastructure/rateLimiting');
  jest.isolateModules(() => {
    mod = require('../infrastructure/rateLimiting');
  });
  const loaded = { generalRateLimiter: mod.limiterFor('general'), GENERAL_RATE_LIMIT: mod.RATE_RULES.general };
  process.env.NODE_ENV = prev;
  return loaded;
}

function appWith(limiter: express.RequestHandler) {
  const app = express();
  app.set('trust proxy', 1);
  app.use('/api', limiter);
  app.get('/api/properties', (_req, res) => { res.json({ ok: true }); });
  return app;
}

describe('general API rate limiter', () => {
  it('lets a long map session through (more than the old 1000-request cap)', async () => {
    const { generalRateLimiter } = loadLimiter();
    const app = appWith(generalRateLimiter);
    for (let i = 0; i < 1200; i++) {
      const res = await request(app).get('/api/properties').set('X-Forwarded-For', '203.0.113.7');
      if (res.status !== 200) throw new Error(`request ${i + 1} got ${res.status}`);
    }
  }, 60_000);

  it('still stops a client that hammers the API, with a friendly message', async () => {
    const { generalRateLimiter, GENERAL_RATE_LIMIT } = loadLimiter();
    const app = appWith(generalRateLimiter);
    let last: request.Response | undefined;
    for (let i = 0; i <= GENERAL_RATE_LIMIT.max; i++) {
      last = await request(app).get('/api/properties').set('X-Forwarded-For', '198.51.100.9');
    }
    expect(last?.status).toBe(429);
    expect(last?.body.message).toMatch(/wait a moment/);
    // Another visitor is unaffected.
    const other = await request(app).get('/api/properties').set('X-Forwarded-For', '198.51.100.10');
    expect(other.status).toBe(200);
  }, 120_000);
});
