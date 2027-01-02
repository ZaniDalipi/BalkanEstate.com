// AI search chat and saved-search names, from the controllers through the real
// SDK to a local stand-in for the Claude API. No real API call is made; the monthly
// message count and the Claude spend are kept in the in-memory test database.

import type { Request, Response } from 'express';

import User from '../../users/infrastructure/models/User';
import { aiChat, generateSearchName } from '../presentation/aiController';
import { say, sent, useFakeClaude } from './fakeClaude';

useFakeClaude();

let user: { _id: unknown };
beforeEach(async () => {
  user = await User.create({ name: 'Searcher', email: 'searcher@example.com', password: 'Secret-pass-1' });
});

const run = async (handler: (req: Request, res: Response) => unknown, body: object) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  await handler({ body, user } as unknown as Request, res as unknown as Response);
  return { status: res.status.mock.calls[0]?.[0] ?? 200, body: res.json.mock.calls[0][0] };
};

describe('AI search chat', () => {
  const chat = (text: string) => run(aiChat, {
    history: [{ sender: 'user', text }],
    properties: Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, city: 'Tirana', price: 90000, description: 'long text' })),
  });
  const reply = { responseMessage: 'Ja apartamentet!', searchQuery: { location: 'Tirana', beds: 2, maxBeds: 2 }, isFinalQuery: true };

  it('returns the reply with the search it understood', async () => {
    say(JSON.stringify(reply));
    expect(await chat('2 dhoma gjumi në Tiranë')).toEqual({ status: 200, body: reply });
  });

  it('sends fixed, cached instructions and keeps what changes out of them', async () => {
    say(JSON.stringify(reply));
    await chat('first question');
    await chat('second question');

    const [a, b] = sent;
    expect(a.system).toEqual(b.system);
    expect(a.system![0].cache_control).toEqual({ type: 'ephemeral' });
    expect(a.system![0].text).toContain('- energyRating ("A+" | "A" |');
    expect(a.system![0].text).toContain('- amenities (array of strings)');

    const message = b.messages[0].content as string;
    expect(message).toContain('user: second question');
    expect(message).toContain('"id":"p14"');
    expect(message).not.toContain('"id":"p15"');
    expect(message).not.toContain('long text');
  });

  it('reads a fenced reply and drops filters that make no sense', async () => {
    say('```json\n' + JSON.stringify({ ...reply, searchQuery: { location: 'Tirana', beds: null, viewType: 'moon', maxPrice: -1 } }) + '\n```');
    expect((await chat('Tirana')).body.searchQuery).toEqual({ location: 'Tirana' });
  });

  it('gives a final reply without criteria an empty search, so everything is shown', async () => {
    say(JSON.stringify({ ...reply, searchQuery: null }));
    expect((await chat('show me what you got')).body.searchQuery).toEqual({});
  });

  it.each(['Sorry, I can only chat.', '{"responseMessage": "cut', '{"searchQuery": {}}'])('asks to rephrase on %s', async (text) => {
    say(text);
    const { status, body } = await chat('hi');
    expect(status).toBe(200);
    expect(body).toMatchObject({ searchQuery: null, isFinalQuery: false });
    expect(body.responseMessage).toContain('rephrase');
  });

  it('answers 503 without a key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect((await chat('hi')).status).toBe(503);
  });
});

describe('saved-search names', () => {
  it('names a search from the filters that are set', async () => {
    say(' Bitola, under €100k ');
    const { body } = await run(generateSearchName, { filters: { query: 'Bitola', maxPrice: 100000, minPrice: null, sellerType: 'any' } });
    expect(body).toEqual({ name: 'Bitola, under €100k' });
    expect(sent[0].messages[0].content).toContain('{"query":"Bitola","maxPrice":100000}');
  });

  it('names an area from its coordinates', async () => {
    say('Zlatibor Mountain Center');
    expect((await run(generateSearchName, { filters: {}, lat: 43.7, lng: 19.7 })).body).toEqual({ name: 'Zlatibor Mountain Center' });
    expect(sent[0].messages[0].content).toContain('Latitude: 43.7');
  });
});
