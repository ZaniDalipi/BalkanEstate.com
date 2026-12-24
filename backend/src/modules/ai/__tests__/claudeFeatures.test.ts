// The Claude features, end to end from the controllers through the real SDK to a
// local stand-in for the Claude API. No real API call is made, no database needed.
process.env.SKIP_TEST_DB = 'true';

import http from 'http';
import type { AddressInfo } from 'net';
import type { Request, Response } from 'express';
import sharp from 'sharp';

jest.mock('../../../models/User', () => ({ __esModule: true, default: { findById: jest.fn() } }));
jest.mock('../../../models/Product', () => ({ __esModule: true, default: { findOne: jest.fn() } }));

// This month's spend, kept in memory instead of the database.
let mockSpentUsd = 0;
jest.mock('../../../models/ClaudeSpend', () => ({
  __esModule: true,
  default: {
    findOne: () => ({ lean: async () => ({ costUsd: mockSpentUsd }) }),
    findOneAndUpdate: (_month: object, update: { $inc: { costUsd: number } }) => {
      mockSpentUsd += update.$inc.costUsd;
      return { lean: async () => ({ costUsd: mockSpentUsd }) };
    },
  },
}));

import User from '../../../models/User';
import Product from '../../../models/Product';
import { calculateDistances, generateDescription } from '../../../controllers/aiController';
import { getNeighborhoodInsights } from '../../../controllers/neighborhoodInsightsController';

/** The parts of a sent request these tests look at. */
interface Sent {
  model: string;
  output_config: { effort: string; format?: { type: string; schema: { required: string[]; additionalProperties: boolean } } };
  messages: { content: string | { type: string; text?: string; source?: { media_type: string; data: string } }[] }[];
}

let sent: Sent[] = [];
let answer: { content: unknown[]; stop_reason: string };
const say = (text: string, stop_reason = 'end_turn') => {
  // A thinking block comes first, as it does when the model thinks.
  answer = { content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text, citations: null }], stop_reason };
};

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', () => {
    sent.push(JSON.parse(body));
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({
      id: 'msg_1', type: 'message', role: 'assistant', model: sent[sent.length - 1].model, stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 5 }, ...answer,
    }));
  });
});

const run = async (handler: (req: Request, res: Response) => unknown, req: object) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  await handler(req as Request, res as unknown as Response);
  return { status: res.status.mock.calls[0]?.[0] ?? 200, body: res.json.mock.calls[0][0] };
};

const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#88a' } }).png().toBuffer();

const PLACE = { lat: 41.33, lng: 19.82, address: 'Rruga e Durrësit 1', city: 'Tirana', country: 'Albania' };
const ANALYSIS = {
  description: 'Banesë', bedrooms: 2, bathrooms: 1, living_rooms: 1, sq_meters: 80, year_built: 2015, parking_spots: 0,
  amenities: [], key_features: [], materials: [], image_tags: [{ index: 0, tag: 'kitchen' }], property_type: 'apartment',
};

beforeAll(async () => {
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((resolve) => { server.close(resolve); }));
beforeEach(() => {
  sent = [];
  process.env.ANTHROPIC_API_KEY = 'test-key';
  delete process.env.CLAUDE_TEXT_MODEL;
  mockSpentUsd = 0;
});

describe('AI listing creator', () => {
  const describeListing = (buffers: Buffer[]) => run(generateDescription, {
    files: buffers.map((buffer) => ({ buffer, mimetype: 'image/png' })),
    body: { language: 'Albanian', propertyType: 'apartment', location: JSON.stringify({ city: 'Tirana' }) },
  });

  it('sends numbered, shrunk photos and returns the analysis', async () => {
    say(JSON.stringify(ANALYSIS));
    const { status, body } = await describeListing([await photo(3000, 2000), await photo(300, 200)]);

    expect(status).toBe(200);
    expect(body).toEqual(ANALYSIS);

    const [{ model, output_config, messages }] = sent;
    expect(model).toBe('claude-haiku-5-5');
    expect(output_config).toMatchObject({ effort: 'low', format: { type: 'json_schema', schema: { additionalProperties: false } } });
    expect(output_config.format!.schema.required).not.toContain('floor_number');

    const blocks = messages[0].content as Exclude<Sent['messages'][0]['content'], string>;
    expect(blocks.map((b) => b.type)).toEqual(['text', 'image', 'text', 'image', 'text']);
    expect([blocks[0].text, blocks[2].text]).toEqual(['Image 0:', 'Image 1:']);
    expect(blocks[4].text).toContain('- City: Tirana');
    expect(blocks[4].text).toContain('exactly 2 entries');
    const sizes = await Promise.all([blocks[1], blocks[3]].map(async (b) => {
      const { width, height, format } = await sharp(Buffer.from(b.source!.data, 'base64')).metadata();
      return { width, height, format };
    }));
    expect(sizes).toEqual([{ width: 1024, height: 683, format: 'jpeg' }, { width: 300, height: 200, format: 'jpeg' }]);
  });

  it('keeps the numbering when one photo cannot be read, and drops tags for photos that do not exist', async () => {
    say(JSON.stringify({ ...ANALYSIS, image_tags: [{ index: 1, tag: 'bedroom' }, { index: 7, tag: 'pool' }] }));
    const { body } = await describeListing([Buffer.from('not a photo'), await photo(300, 200)]);

    expect(body.image_tags).toEqual([{ index: 1, tag: 'bedroom' }]);
    const blocks = sent[0].messages[0].content as { type: string; text?: string }[];
    expect(blocks[0].text).toMatch(/^Image 0: this file could not be opened/);
    expect(blocks[1].text).toBe('Image 1:');
  });

  it('answers 500 without calling Claude when no photo can be read', async () => {
    const { status } = await describeListing([Buffer.from('not a photo')]);
    expect(status).toBe(500);
    expect(sent).toHaveLength(0);
  });

  it.each(['refusal', 'max_tokens'])('answers 500 when Claude stops with %s', async (stopReason) => {
    say(JSON.stringify(ANALYSIS), stopReason);
    expect((await describeListing([await photo(30, 20)])).status).toBe(500);
  });

  it('answers 503 without a key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect((await describeListing([await photo(30, 20)])).status).toBe(503);
  });
});

describe('the monthly photo limit of a plan', () => {
  const user = {
    imageDescriptionUsage: { monthlyCount: 0, monthResetDate: new Date(Date.now() + 86_400_000) },
    isSubscribed: true, hasActiveSubscription: () => true, subscriptionPlan: 'pro', save: jest.fn(),
  };
  const describePhoto = async () => run(generateDescription, {
    files: [{ buffer: await photo(30, 20) }], body: { language: 'Albanian', propertyType: 'apartment' }, user: { _id: 'u1' },
  });
  beforeEach(() => {
    user.imageDescriptionUsage.monthlyCount = 0;
    (User.findById as jest.Mock).mockResolvedValue(user);
    (Product.findOne as jest.Mock).mockResolvedValue({ imageDescriptionLimit: 1 });
  });

  it('counts an analysis that worked and then refuses the next', async () => {
    say(JSON.stringify(ANALYSIS));
    expect((await describePhoto()).status).toBe(200);
    expect(user.imageDescriptionUsage.monthlyCount).toBe(1);
    expect((await describePhoto()).status).toBe(429);
  });

  it('does not count an analysis that failed', async () => {
    say('', 'refusal');
    expect((await describePhoto()).status).toBe(500);
    expect(user.imageDescriptionUsage.monthlyCount).toBe(0);
  });
});

describe('listing distances', () => {
  it('returns the four distances', async () => {
    const distances = { distanceToCenter: 1.2, distanceToSea: 33, distanceToSchool: 0.4, distanceToHospital: 2 };
    say(JSON.stringify(distances));
    expect(await run(calculateDistances, { body: PLACE })).toEqual({ status: 200, body: distances });
    expect(sent[0].messages[0].content).toContain('Coordinates: 41.33, 19.82');
  });
});

describe('neighbourhood insights', () => {
  const user = { neighborhoodInsights: { monthlyCount: 0, monthResetDate: new Date(Date.now() + 86_400_000) }, isSubscribed: false, save: jest.fn() };
  const report = () => run(getNeighborhoodInsights, { body: { ...PLACE, language: 'Albanian' }, user: { _id: 'u1' } });
  beforeEach(() => {
    user.neighborhoodInsights.monthlyCount = 0;
    (User.findById as jest.Mock).mockResolvedValue(user);
  });

  it('returns the report in the asked language, on the model set in the environment, and counts it', async () => {
    process.env.CLAUDE_TEXT_MODEL = 'claude-opus-5-6';
    say('  **Shkolla** pranë  ');
    const { status, body } = await report();

    expect(status).toBe(200);
    expect(body).toMatchObject({ insights: '**Shkolla** pranë', usage: { used: 1 } });
    expect(sent[0].model).toBe('claude-opus-5-6');
    expect(sent[0].output_config).toEqual({ effort: 'low' });
    expect(sent[0].messages[0].content).toContain('MUST be written in Albanian');
  });

  it('does not count a report that failed', async () => {
    say('', 'refusal');
    expect((await report()).status).toBe(500);
    expect(user.neighborhoodInsights.monthlyCount).toBe(0);
  });
});

describe('the monthly Claude budget', () => {
  it('adds the cost of every call, an unusable answer included', async () => {
    say('', 'refusal');
    await run(calculateDistances, { body: PLACE });
    expect(mockSpentUsd).toBeCloseTo((10 * 0.1 + 5 * 0.5) / 1_000_000, 12);
  });

  it('stops all three features with a 503, without calling Claude, once it is spent', async () => {
    mockSpentUsd = 10;
    const user = { neighborhoodInsights: { monthlyCount: 0, monthResetDate: new Date(Date.now() + 86_400_000) }, save: jest.fn() };
    (User.findById as jest.Mock).mockResolvedValue(user);

    const answers = [
      await run(calculateDistances, { body: PLACE }),
      await run(generateDescription, { files: [{ buffer: await photo(30, 20) }], body: { language: 'Albanian', propertyType: 'apartment' } }),
      await run(getNeighborhoodInsights, { body: PLACE, user: { _id: 'u1' } }),
    ];
    expect(answers.map(({ status, body }) => [status, body.code])).toEqual(Array(3).fill([503, 'AI_BUDGET_REACHED']));
    expect(user.neighborhoodInsights.monthlyCount).toBe(0);
    expect(sent).toHaveLength(0);
  });
});
