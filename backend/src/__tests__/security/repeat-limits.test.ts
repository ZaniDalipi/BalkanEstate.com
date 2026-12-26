/** The same change again and again, on any route. */
process.env.SKIP_TEST_DB = 'true';

import express from 'express';
import request from 'supertest';
import { actionOf, paceOf } from '../../infrastructure/rateLimiting/actions';

type RateLimiting = typeof import('../../infrastructure/rateLimiting');

const load = (env: string): RateLimiting => {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = env;
  let loaded!: RateLimiting;
  jest.isolateModules(() => {
    loaded = require('../../infrastructure/rateLimiting') as RateLimiting;
    // Built on first use, so they have to be made while the other NODE_ENV is set
    for (const name of ['writes', 'actionHour', 'actionQuarter', 'actionMinute', 'quickMinute'] as const) loaded.limiterFor(name);
  });
  process.env.NODE_ENV = before;
  return loaded;
};

const appFor = (env = 'production') => {
  const app = express();
  app.set('trust proxy', 1);
  app.use('/api', load(env).repeatLimits);
  app.use((_req, res) => { res.json({ ok: true }); });
  return app;
};

const send = async (app: express.Express, times: number, call: (n: number) => { method: 'post' | 'put' | 'delete' | 'get'; path: string }, ip = '203.0.113.7') => {
  const counts: Record<number, number> = {};
  let last!: request.Response;
  for (let n = 0; n < times; n += 1) {
    const { method, path } = call(n);
    last = await request(app)[method](`/api${path}`).set('X-Forwarded-For', ip);
    counts[last.status] = (counts[last.status] ?? 0) + 1;
  }
  return { counts, last };
};

describe('repeated changes', () => {
  it.each(['production', 'development'])('are stopped after 30 in a minute, and only for that visitor and that action (%s)', async (env) => {
    const app = appFor(env);
    const { counts, last } = await send(app, 50, () => ({ method: 'post', path: '/saved-searches' }));
    expect(counts).toEqual({ 200: 30, 429: 20 });
    expect(last.body).toMatchObject({ code: 'RATE_LIMITED' });
    expect(last.body.retryAfter).toBeLessThanOrEqual(60);

    expect((await send(app, 1, () => ({ method: 'post', path: '/saved-searches' }), '203.0.113.8')).counts).toEqual({ 200: 1 });
    expect((await send(app, 1, () => ({ method: 'post', path: '/agencies' }))).counts).toEqual({ 200: 1 });
    expect((await send(app, 1, () => ({ method: 'get', path: '/saved-searches' }))).counts).toEqual({ 200: 1 });
  });

  it('count as one action whichever listing they are about', async () => {
    const { counts } = await send(appFor(), 40, (n) => ({ method: 'delete', path: `/properties/65f0c0ffee65f0c0ffee65${String(n).padStart(2, '0')}` }));
    expect(counts).toEqual({ 200: 30, 429: 10 });
  });

  it('wait much longer for a loop that does not stop', async () => {
    const app = appFor();
    const { last } = await send(app, 121, () => ({ method: 'post', path: '/agencies' }));
    expect(last.status).toBe(429);
    expect(last.body.retryAfter).toBeGreaterThan(800);
    const { last: later } = await send(app, 180, () => ({ method: 'post', path: '/agencies' }));
    expect(later.body.retryAfter).toBeGreaterThan(3000);
  }, 30000);

  it('leave room for what people do in a row', async () => {
    expect((await send(appFor(), 100, () => ({ method: 'post', path: '/favorites/toggle' }))).counts).toEqual({ 200: 100 });
  });

  it('are stopped too when a script takes turns between made-up addresses', async () => {
    const letters = (n: number) => [...String(n)].map((digit) => 'abcdefghij'[Number(digit)]).join('');
    const { counts } = await send(appFor(), 1010, (n) => ({ method: 'post', path: `/x/${letters(n)}` }));
    expect(counts).toEqual({ 200: 1000, 429: 10 });
  }, 60000);
});

describe('which changes are counted how', () => {
  const pace = (method: string, path: string) => paceOf({ method, path });

  it('reads are not', () => expect(pace('GET', '/properties')).toBeNull());
  it.each(['/auth/signup', '/agencies', '/conversations', '/dashboard/developments', '/reviews', '/a-route-made-tomorrow', '/webhooksx'])('%s like a person', (path) => {
    expect(pace('POST', path)).toBe('person');
  });
  it.each(['/admin/users/1', '/conversations/1/messages', '/dashboard/developments/1/units', '/favorites/toggle/', '/FAVORITES/toggle'])('%s as something done in a row', (path) => {
    expect(pace('POST', path)).toBe('quick');
  });
  it.each(['/webhooks/app-store', '/payments/paysera/webhook', '/analytics/track', '/view-stats/track', '/articles/a-b/view'])('%s elsewhere', (path) => {
    expect(pace('POST', path)).toBe('background');
  });
  it('one name per action', () => {
    expect(actionOf({ method: 'PUT', path: '/Properties/65f0c0ffee//' })).toBe('PUT /properties/:id');
    expect(actionOf({ method: 'PATCH', path: '/properties/12/mark-sold' })).toBe('PATCH /properties/:id/mark-sold');
  });
});
