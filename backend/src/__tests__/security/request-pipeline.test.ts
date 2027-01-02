/** The security middleware in the order the server uses it. */
process.env.SKIP_TEST_DB = 'true';

import express from 'express';
import request from 'supertest';
import { applyRequestSanitizers, applySecurityMiddleware } from '../../middleware/security';
import { apiNotFound, describeError, errorHandler, safeErrorBody } from '../../middleware/errorHandler';
import { isCloudflareAddress, resolveClientIp, trustedProxyHops } from '../../infrastructure/security/clientIp';
import { AppError } from '../../shared/http/coded';

const createApp = () => {
  const app = express();
  app.set('trust proxy', 1);
  applySecurityMiddleware(app);
  app.use(express.json({ limit: '1kb' }));
  applyRequestSanitizers(app);
  app.post('/api/echo', (req, res) => { res.json({ body: req.body, query: req.query, ip: req.ip }); });
  app.get('/api/echo', (req, res) => { res.json({ query: req.query, ip: req.ip }); });
  app.get('/api/boom', () => { throw new Error('E11000 duplicate key in secret_collection'); });
  app.get('/api/refused', () => { throw AppError.forbidden(); });
  app.use('/api', apiNotFound);
  app.use(errorHandler);
  return app;
};

describe('request bodies', () => {
  it('lose operator keys at any depth, and only the keys', async () => {
    const { body } = await request(createApp()).post('/api/echo')
      .send({ email: { $gt: '' }, list: [{ $where: '1' }], password: '$aBc$1', path: "$['price']" });
    expect(body.body).toEqual({ email: { _gt: '' }, list: [{ _where: '1' }], password: '$aBc$1', path: "$['price']" });
  });

  it('lose prototype keys', async () => {
    const { body } = await request(createApp()).post('/api/echo').type('json').send('{"a":1,"__proto__":{"x":1},"b":{"constructor":{"y":1}}}');
    expect(body.body).toEqual({ a: 1, b: {} });
  });

  it('that are too large or not JSON get a clear 4xx', async () => {
    const big = await request(createApp()).post('/api/echo').send({ a: 'x'.repeat(2000) });
    expect([big.status, big.body.code]).toEqual([413, 'BODY_TOO_LARGE']);
    const broken = await request(createApp()).post('/api/echo').type('json').send('{"a":');
    expect([broken.status, broken.body.code]).toEqual([400, 'INVALID_JSON']);
  });
});

describe('query strings', () => {
  it('keep one value per name, except the list filters', async () => {
    const { body } = await request(createApp()).get('/api/echo?city=Split&city=Zadar&tags=a&tags=b');
    expect(body.query).toEqual({ city: 'Zadar', tags: ['a', 'b'] });
  });

  it('keep shared search links and other alphabets as they are', async () => {
    const { body } = await request(createApp()).get(`/api/echo?minPrice=100000&city=${encodeURIComponent('Скопје')}&bbox=1.5,2,3,4`);
    expect(body.query).toEqual({ minPrice: '100000', city: 'Скопје', bbox: '1.5,2,3,4' });
  });
});

describe('error answers', () => {
  it('say nothing about the inside and carry the request id', async () => {
    const res = await request(createApp()).get('/api/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'Internal server error', requestId: res.headers['x-request-id'] });
  });

  it('keep the meaning of a refusal', async () => {
    expect((await request(createApp()).get('/api/refused')).body.code).toBe('FORBIDDEN');
    expect((await request(createApp()).get('/api/nothing-here')).body).toEqual({ message: 'Route not found' });
  });

  it('drop exception texts a handler put in a 500 body, but keep machine codes', () => {
    expect(safeErrorBody({ message: 'Failed to save', error: 'connect ECONNREFUSED 10.0.0.4', stack: 'at x' })).toEqual({ message: 'Failed to save' });
    expect(safeErrorBody({ success: false, message: 'E11000 duplicate key' })).toEqual({ success: false, message: 'Internal server error' });
    expect(safeErrorBody({ message: 'Off', error: 'NOT_CONFIGURED' })).toEqual({ message: 'Off', error: 'NOT_CONFIGURED' });
  });

  it('treats unknown errors as unknown', () => { expect(describeError(new Error('x'))).toBeNull(); });
});

describe('the visitor address', () => {
  it('ignores what a client writes into X-Forwarded-For', async () => {
    const { body } = await request(createApp()).get('/api/echo').set('X-Forwarded-For', '9.9.9.9, 203.0.113.7');
    expect(body.ip).toBe('203.0.113.7');
  });

  it('believes CF-Connecting-IP only from Cloudflare', () => {
    expect(isCloudflareAddress('::ffff:104.16.1.1')).toBe(true);
    expect(resolveClientIp('104.16.1.1', '203.0.113.7')).toBe('203.0.113.7');
    expect(resolveClientIp('198.51.100.1', '203.0.113.7')).toBe('198.51.100.1');
    expect(resolveClientIp('104.16.1.1', 'not-an-ip')).toBe('104.16.1.1');
  });

  it('takes the number of proxies from the settings, within reason', () => {
    expect(trustedProxyHops({})).toBe(1);
    expect(trustedProxyHops({ TRUST_PROXY_HOPS: '2' })).toBe(2);
    expect(trustedProxyHops({ TRUST_PROXY_HOPS: 'all' })).toBe(1);
  });
});
