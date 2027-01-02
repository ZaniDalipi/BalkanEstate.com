// Every model is mocked below — no database needed (see `usesDatabase` in setup.ts).
process.env.SKIP_TEST_DB = 'true';
process.env.R2_PUBLIC_URL = 'https://media.example.com';

import type { Request, Response } from 'express';
import sharp from 'sharp';

jest.mock('../modules/ai/infrastructure/geminiService', () => ({
  restyleRoomImage: jest.fn(),
  RestyleError: jest.requireActual('../modules/ai/infrastructure/geminiService').RestyleError,
}));
jest.mock('../modules/users/infrastructure/models/User', () => ({
  __esModule: true,
  default: { findById: jest.fn(), updateOne: jest.fn(), findOneAndUpdate: jest.fn() },
}));
jest.mock('../modules/properties/infrastructure/models/Property', () => ({ __esModule: true, default: { exists: jest.fn() } }));
jest.mock('../modules/residences/infrastructure/models/Development', () => ({ __esModule: true, default: { exists: jest.fn() } }));
jest.mock('../modules/property-feeds/infrastructure/models/ImportedListingDraft', () => ({ __esModule: true, default: { exists: jest.fn() } }));
jest.mock('../modules/media/infrastructure/imageProxyService', () => ({
  fetchExternalImage: jest.fn(),
  ImageProxyError: class ImageProxyError extends Error {
    constructor(public readonly status: number, message: string) { super(message); }
  },
}));

import * as geminiService from '../modules/ai/infrastructure/geminiService';
import User from '../modules/users/infrastructure/models/User';
import Property from '../modules/properties/infrastructure/models/Property';
import Development from '../modules/residences/infrastructure/models/Development';
import ImportedListingDraft from '../modules/property-feeds/infrastructure/models/ImportedListingDraft';
import { fetchExternalImage } from '../modules/media/infrastructure/imageProxyService';
import { restyleRoom } from '../modules/ai/presentation/aiController';
import { unwrapImageProxyUrl } from '../modules/ai/application/feedPhotoSource';

/**
 * Photos of imported feed listings stay on the source site. The room styler
 * fetches them on demand (never storing them) — but only photos of the listing
 * named in the request.
 */
const FEED_URL = 'https://feeds.example.com/photos/123/living.jpg';
const PROPERTY_ID = '64b7f0c2a1b2c3d4e5f60718';

const makeRes = () => {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res) as any;
  res.json = jest.fn().mockReturnValue(res) as any;
  return res as Response;
};
const makeReq = (body: unknown, user?: unknown): Request => ({ body, user } as unknown as Request);

describe('restyleRoom with an external feed photo', () => {
  const mockGenerate = geminiService.restyleRoomImage as jest.Mock;
  const mockExists = (Property as any).exists as jest.Mock;
  const mockFetch = fetchExternalImage as jest.Mock;
  let jpeg: Buffer;

  beforeAll(async () => {
    jpeg = await sharp({ create: { width: 8, height: 6, channels: 3, background: '#ffffff' } }).jpeg().toBuffer();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GOOGLE_AI_API_KEY = 'test-key';
    (User as any).findById.mockResolvedValue(null);
    (User as any).findOneAndUpdate.mockReturnValue({ select: () => ({ lean: async () => ({}) }) });
    mockGenerate.mockResolvedValue({ imageBase64: 'AAAA', mimeType: 'image/png' });
    mockFetch.mockResolvedValue(jpeg);
    mockExists.mockResolvedValue({ _id: PROPERTY_ID });
  });

  it('restyles a photo of the listing and returns it inline, without storing it', async () => {
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian', propertyId: PROPERTY_ID }), res);
    expect(mockExists).toHaveBeenCalledWith({
      _id: PROPERTY_ID,
      $or: [{ imageUrl: FEED_URL }, { 'images.url': FEED_URL }],
    });
    expect(mockFetch).toHaveBeenCalledWith(FEED_URL);
    expect(mockGenerate).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ imageDataUrl: 'data:image/png;base64,AAAA', style: 'scandinavian' });
  });

  it('accepts the resizing-proxy URL the browser shows and fetches the source behind it', async () => {
    const proxied = `https://api.example.com/api/image-proxy?url=${encodeURIComponent(FEED_URL)}&w=1600`;
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: proxied, style: 'scandinavian', propertyId: PROPERTY_ID }), res);
    expect(mockFetch).toHaveBeenCalledWith(FEED_URL);
    expect(mockGenerate).toHaveBeenCalled();
  });

  it('without a listing id, restyles a photo that belongs to some listing', async () => {
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian' }), res);
    expect(mockExists).toHaveBeenCalledWith({ 'images.url': FEED_URL });
    expect(mockFetch).toHaveBeenCalledWith(FEED_URL);
    expect(mockGenerate).toHaveBeenCalled();
  });

  it('without a listing id, refuses a photo no listing has', async () => {
    mockExists.mockResolvedValue(null);
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian' }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ reason: 'not_owned' }));
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it('refuses a photo that does not belong to the listing', async () => {
    mockExists.mockResolvedValue(null);
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: 'https://evil.example.com/x.jpg', style: 'scandinavian', propertyId: PROPERTY_ID }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ reason: 'not_owned' }));
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it('restyles an external photo of a development', async () => {
    const mockDev = (Development as any).exists as jest.Mock;
    mockDev.mockResolvedValue({ _id: PROPERTY_ID });
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian', developmentId: PROPERTY_ID }), res);
    expect(mockDev).toHaveBeenCalledWith({
      _id: PROPERTY_ID,
      $or: [{ coverImage: FEED_URL }, { 'gallery.url': FEED_URL }, { 'milestones.photoUrl': FEED_URL }],
    });
    expect(mockFetch).toHaveBeenCalledWith(FEED_URL);
    expect(mockGenerate).toHaveBeenCalled();
  });

  it("restyles a photo of the signed-in user's own import draft", async () => {
    const mockDraft = (ImportedListingDraft as any).exists as jest.Mock;
    mockDraft.mockResolvedValue({ _id: PROPERTY_ID });
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian', draftId: PROPERTY_ID }, { _id: 'user-7' }), res);
    expect(mockDraft).toHaveBeenCalledWith(expect.objectContaining({ _id: PROPERTY_ID, userId: 'user-7' }));
    expect(mockFetch).toHaveBeenCalledWith(FEED_URL);
    expect(mockGenerate).toHaveBeenCalled();
  });

  it('refuses a draft photo when nobody is signed in, and another account\'s draft', async () => {
    const mockDraft = (ImportedListingDraft as any).exists as jest.Mock;
    mockExists.mockResolvedValue(null); // a draft's photo is not on any published listing
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian', draftId: PROPERTY_ID }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockDraft).not.toHaveBeenCalled();

    mockDraft.mockResolvedValue(null); // the draft belongs to someone else
    const res2 = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian', draftId: PROPERTY_ID }, { _id: 'user-8' }), res2);
    expect(res2.status).toHaveBeenCalledWith(400);
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it('returns 502 and counts nothing when the source site cannot be reached', async () => {
    mockFetch.mockRejectedValue(new Error('down'));
    const res = makeRes();
    await restyleRoom(makeReq({ imageUrl: FEED_URL, style: 'scandinavian', propertyId: PROPERTY_ID }), res);
    expect(res.status).toHaveBeenCalledWith(502);
    expect(mockGenerate).not.toHaveBeenCalled();
    expect((User as any).findOneAndUpdate).not.toHaveBeenCalled();
  });
});

describe('unwrapImageProxyUrl', () => {
  it('returns the source behind a proxy URL', () => {
    expect(unwrapImageProxyUrl(`https://a.test/api/image-proxy?url=${encodeURIComponent(FEED_URL)}`)).toBe(FEED_URL);
  });
  it('leaves other URLs alone, including a non-http source', () => {
    expect(unwrapImageProxyUrl(FEED_URL)).toBe(FEED_URL);
    expect(unwrapImageProxyUrl('https://a.test/api/image-proxy?url=file%3A%2F%2F%2Fetc%2Fpasswd')).toBe('https://a.test/api/image-proxy?url=file%3A%2F%2F%2Fetc%2Fpasswd');
  });
});
