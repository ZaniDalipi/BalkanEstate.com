// The room styler on Cloudflare. The network is replaced; no real call is made.
process.env.SKIP_TEST_DB = 'true';

import sharp from 'sharp';
import { getRoomStyle, ROOM_STYLES, EXTERIOR_STYLES } from '../domain/roomStyles';
import { cloudflareOutputSize, cloudflarePrompt, isCloudflareImagesConfigured, roomStylerProvider } from '../infrastructure/cloudflareImages';
import { restyleRoomImage, RestyleError } from '../infrastructure/geminiService';

const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#88a' } }).jpeg().toBuffer();
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

const ENV = { ROOM_STYLER_PROVIDER: 'cloudflare', CLOUDFLARE_AI_TOKEN: 'token', R2_ACCOUNT_ID: 'acct' };
const realFetch = global.fetch;
const mockFetch = jest.fn();
beforeEach(() => {
  Object.assign(process.env, ENV);
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  mockFetch.mockReset();
  global.fetch = mockFetch;
});
afterAll(() => {
  for (const key of Object.keys(ENV)) delete process.env[key];
  global.fetch = realFetch;
});

const restyle = async () => {
  const style = getRoomStyle('scandinavian')!;
  return restyleRoomImage((await picture(1600, 1067)).toString('base64'), 'image/jpeg', style.id, style.label, style.prompt);
};

it('sends the photo below 512px and returns the picture in the proportions of the photo', async () => {
  const debug = jest.spyOn(console, 'debug').mockImplementation();
  mockFetch.mockResolvedValue(answer(200, { result: { image: (await picture(1248, 832)).toString('base64') } }));
  const result = await restyle();

  const [url, { headers, body }] = mockFetch.mock.calls[0];
  expect(url).toBe('https://api.cloudflare.com/client/v4/accounts/acct/ai/run/@cf/black-forest-labs/flux-2-klein-4b');
  expect(headers.Authorization).toBe('Bearer token');
  const sent = await sharp(Buffer.from(await (body.get('input_image_0') as Blob).arrayBuffer())).metadata();
  expect([sent.width, sent.height]).toEqual([511, 340]);
  expect(body.get('prompt')).toContain('Scandinavian');

  expect(debug).toHaveBeenCalledWith(expect.stringContaining('used CLOUDFLARE (@cf/black-forest-labs/flux-2-klein-4b)'));
  debug.mockRestore();

  const made = await sharp(Buffer.from(result.imageBase64, 'base64')).metadata();
  expect(made.width! / made.height!).toBeCloseTo(1600 / 1067, 2);
});

it.each([
  [429, 'unavailable', 'quota'],
  [401, 'unavailable', 'auth'],
  [500, 'unavailable', 'overloaded'],
  [400, 'no_image', undefined],
])('explains an answer of %d', async (status, kind, reason) => {
  mockFetch.mockResolvedValue(answer(status, { errors: [{ code: 1, message: 'no' }] }));
  const error = await restyle().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(RestyleError);
  expect(error).toMatchObject({ kind, reason });
});

it('explains a network failure', async () => {
  mockFetch.mockRejectedValue(new Error('ECONNRESET'));
  await expect(restyle()).rejects.toMatchObject({ kind: 'unavailable', reason: 'overloaded' });
});

it.each([[511, 341], [341, 511], [511, 511], [511, 200]])('makes at most a megapixel from %dx%d', (width, height) => {
  const size = cloudflareOutputSize(width, height);
  expect(size.width * size.height).toBeLessThanOrEqual(1024 * 1024);
  expect(size.width % 16 + size.height % 16).toBe(0);
  expect(size.width / size.height).toBeCloseTo(width / height, 1);
});

it('has a short prompt for every style', () => {
  for (const { id, label, prompt, category = 'interior' } of [...ROOM_STYLES, ...EXTERIOR_STYLES]) {
    const text = cloudflarePrompt({ styleId: id, styleLabel: label, stylePrompt: prompt, category });
    expect(text).toContain(prompt);
    expect(text.split(' ').length).toBeLessThan(200);
  }
});

it.each([['cloudflare', 'cloudflare'], [' Cloudflare ', 'cloudflare'], ['cloudfare', 'gemini'], ['', 'gemini']])(
  'ROOM_STYLER_PROVIDER=%p means %s',
  (value, provider) => {
    process.env.ROOM_STYLER_PROVIDER = value;
    expect(roomStylerProvider()).toBe(provider);
  },
);

it('needs a token', () => {
  expect(isCloudflareImagesConfigured()).toBe(true);
  delete process.env.CLOUDFLARE_AI_TOKEN;
  expect(isCloudflareImagesConfigured()).toBe(false);
});
