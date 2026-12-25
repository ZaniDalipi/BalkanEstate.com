/**
 * The admin content image uploads (articles, villa destinations, city
 * showcase, city photos) store the photo in R2 and hand back its URL.
 *
 * Regression: these routes passed a media kind that doesn't exist
 * ('listing'), so every upload threw "Unknown media kind" and answered 500.
 */

const bucket = new Map<string, string>();
jest.mock('@aws-sdk/client-s3', () => {
  class Command {
    constructor(public input: any) {}
  }
  class PutObjectCommand extends Command {}
  class DeleteObjectsCommand extends Command {}
  class CopyObjectCommand extends Command {}
  class GetObjectCommand extends Command {}
  class S3Client {
    async send(cmd: Command) {
      const { input } = cmd as any;
      if (cmd instanceof PutObjectCommand) bucket.set(`${input.Bucket}/${input.Key}`, input.ContentType);
      return {};
    }
  }
  return { S3Client, PutObjectCommand, DeleteObjectsCommand, CopyObjectCommand, GetObjectCommand };
});

jest.mock('../middleware/auth', () => ({
  ...jest.requireActual('../middleware/auth'),
  protect: (req: any, _res: any, next: any) => {
    req.user = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', role: 'admin' };
    next();
  },
}));
jest.mock('../modules/identity', () => ({
  ...jest.requireActual('../modules/identity'),
  requireConfirmedChange: (_req: any, _res: any, next: any) => next(),
}));
jest.mock('../middleware/adminAuth', () => ({
  ...jest.requireActual('../middleware/adminAuth'),
  checkAdminRole: (_req: any, _res: any, next: any) => next(),
  logAdminAction: () => (_req: any, _res: any, next: any) => next(),
}));

process.env.R2_ACCOUNT_ID = 'acct';
process.env.R2_ACCESS_KEY_ID = 'key';
process.env.R2_SECRET_ACCESS_KEY = 'secret';
process.env.R2_BUCKET = 'media';
process.env.R2_PRIVATE_BUCKET = 'media-private';
process.env.R2_PUBLIC_URL = 'https://media.example.com';

import express from 'express';
import request from 'supertest';
import sharp from 'sharp';
import MediaAsset from '../models/MediaAsset';

const createTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use('/api/admin', require('../routes/adminRoutes').default);
  return app;
};

const photo = () => sharp({ create: { width: 1200, height: 800, channels: 3, background: '#3a7' } }).jpeg().toBuffer();

describe('admin content image uploads', () => {
  let app: express.Express;
  beforeAll(() => {
    app = createTestApp();
  });
  beforeEach(() => bucket.clear());

  it.each([
    ['/api/admin/articles/upload-image', 'site-content'],
    ['/api/admin/villa-destinations/upload-image', 'destination'],
    ['/api/admin/city-showcase/upload-image', 'city'],
    ['/api/admin/city-photos/upload', 'city'],
  ])('%s stores the photo in R2 and returns its URL', async (route, kind) => {
    const res = await request(app).post(route).attach('image', await photo(), 'photo.jpg');

    expect(res.status).toBe(200);
    expect(res.body.url.startsWith('https://media.example.com/')).toBe(true);
    const asset = await MediaAsset.findOne({ key: res.body.publicId }).lean();
    expect(asset?.kind).toBe(kind);
    expect(bucket.has(`media/${res.body.publicId}/original.jpg`)).toBe(true);
  });

  it('answers 400 when no file is sent', async () => {
    const res = await request(app).post('/api/admin/articles/upload-image');
    expect(res.status).toBe(400);
  });
});
