/** MongoDB operators in a request body never reach a query: checked through the app's own middleware order. */
process.env.SKIP_TEST_DB = 'true';

import express from 'express';
import request from 'supertest';
import { registerGlobalMiddleware } from '../composition/registerMiddleware';

const app = express();
registerGlobalMiddleware(app);
app.post('/echo', (req, res) => { res.json(req.body); });
const echo = async (body: object) => (await request(app).post('/echo').send(body)).body;

describe('request bodies', () => {
  it('lose their operators at every depth', async () => {
    expect(await echo({ email: { $gt: '' }, list: [{ $where: '1' }], deep: { a: { $ne: null } } }))
      .toEqual({ email: { _gt: '' }, list: [{ _where: '1' }], deep: { a: { _ne: null } } });
  });

  it('lose them in form posts too', async () => {
    const res = await request(app).post('/echo').type('form').send('email[$gt]=&name=Ana');
    expect(res.body).toEqual({ email: { _gt: '' }, name: 'Ana' });
  });

  it('keep every value, dollar signs included', async () => {
    const body = { password: 'Pa$sword$1', path: "$['items'][0].$id", price: 5, on: true, none: null, tags: ['a', 'b'], 'dotted.key': 1 };
    expect(await echo(body)).toEqual(body);
  });
});
