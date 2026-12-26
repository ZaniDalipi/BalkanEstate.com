const mockBucket = new Map<string, string>();
jest.mock('@aws-sdk/client-s3', () => {
  class Command { constructor(public input: { Bucket: string; Key: string; ContentType?: string; Delete?: { Objects: { Key: string }[] } }) {} }
  class PutObjectCommand extends Command {}
  class DeleteObjectsCommand extends Command {}
  class CopyObjectCommand extends Command {}
  class GetObjectCommand extends Command {}
  class S3Client {
    async send({ input, constructor }: Command) {
      if (constructor === PutObjectCommand) mockBucket.set(`${input.Bucket}/${input.Key}`, input.ContentType ?? '');
      if (constructor === DeleteObjectsCommand) input.Delete!.Objects.forEach(({ Key }) => mockBucket.delete(`${input.Bucket}/${Key}`));
      return {};
    }
  }
  return { S3Client, PutObjectCommand, DeleteObjectsCommand, CopyObjectCommand, GetObjectCommand };
});
jest.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: async (_client: unknown, { input }: { input: { Bucket: string; Key: string } }) => `https://storage.example.com/${input.Bucket}/${input.Key}?signed` }));
Object.assign(process.env, { R2_ACCOUNT_ID: 'acct', R2_ACCESS_KEY_ID: 'key', R2_SECRET_ACCESS_KEY: 'x', R2_BUCKET: 'media', R2_PRIVATE_BUCKET: 'closed', R2_PUBLIC_URL: 'https://media.example.com' });

import mongoose from 'mongoose';
import sharp from 'sharp';
import request from 'supertest';
import { appWith, makeAgency, signInAs, type Person } from '../../../__tests__/security/helpers';
import Agency from '../../../models/Agency';
import MediaAsset from '../../../models/MediaAsset';
import achievementRoutes from '../../../routes/achievementRoutes';
import agencyRoutes from '../../../routes/agencyRoutes';
import { deleteUserPersonalMedia } from '../../../services/mediaService';
import { encodeId } from '../../../utils/idObfuscation';

const app = appWith('/api/achievements', achievementRoutes);
app.use('/api/agencies', agencyRoutes);
const award = { type: 'award', title: 'Best agency 2025', issuingOrganization: 'Chamber of trade', dateReceived: '2025-05-20', expiryDate: '2030-05-20', description: 'For the whole region' };
const pdf = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF');
const png = () => sharp({ create: { width: 300, height: 200, channels: 3, background: '#3a7' } }).png().toBuffer();
const stored = () => [...mockBucket.keys()].filter((key) => key.includes('achievements'));

const send = (method: 'post' | 'put', path: string, who: Person, fields: Record<string, string>, file?: { data: Buffer; name: string; type: string }) => {
  const call = request(app)[method](`/api/achievements${path}`).set(who.auth);
  Object.entries(fields).forEach(([name, value]) => call.field(name, value));
  return file ? call.attach('document', file.data, { filename: file.name, contentType: file.type }) : call;
};
const start = async () => {
  const owner = await signInAs({ role: 'agent' });
  const agency = await makeAgency(owner);
  return { owner, id: String(agency._id), path: `/agency/${agency._id}` };
};
const listOf = async (path: string) => (await request(app).get(`/api/achievements${path}`)).body.achievements;

beforeEach(() => mockBucket.clear());

describe('achievements of an agency', () => {
  it('are saved, shown on its page, and can be changed and removed right after', async () => {
    const { owner, id, path } = await start();
    const added = await request(app).post(`/api/achievements${path}`).set(owner.auth).send(award);
    expect(added.status).toBe(201);
    expect(await listOf(path)).toMatchObject([{ title: award.title, issuingOrganization: award.issuingOrganization, hasFile: false, isVerified: false }]);
    expect((await request(app).get(`/api/agencies/${id}`)).body.agency.achievements).toMatchObject([{ id: added.body.achievement.id, title: award.title }]);

    const changed = await request(app).put(`/api/achievements${path}/${added.body.achievement.id}`).set(owner.auth).send({ title: 'Best agency 2026', expiryDate: '' });
    expect(changed.status).toBe(200);
    const [after] = await listOf(path);
    expect(after).toMatchObject({ title: 'Best agency 2026', type: 'award', description: award.description });
    expect(after).not.toHaveProperty('expiryDate');

    const inDatabase = (await Agency.findById(id).lean())!.achievements![0] as unknown as { _id: mongoose.Types.ObjectId };
    expect((await request(app).delete(`/api/achievements${path}/${encodeId(String(inDatabase._id))}`).set(owner.auth)).status).toBe(200);
    expect(await listOf(path)).toEqual([]);
  });

  it('are saved even when an older part of the agency would no longer pass the checks', async () => {
    const { owner, id, path } = await start();
    await Agency.collection.updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $unset: { phone: 1, city: 1, email: 1 } });
    expect((await request(app).post(`/api/achievements${path}`).set(owner.auth).send(award)).status).toBe(201);
    expect(await listOf(path)).toHaveLength(1);
  });

  it('say which field is wrong, and keep nothing', async () => {
    const { owner, path } = await start();
    const wrong: [string, Record<string, unknown>][] = [
      ['type', { type: 'king' }], ['title', { title: ' a ' }], ['title', { title: { $gt: '' } }], ['title', { title: 'a'.repeat(121) }],
      ['issuingOrganization', { issuingOrganization: '' }], ['dateReceived', { dateReceived: '' }], ['dateReceived', { dateReceived: '2999-01-01' }],
      ['expiryDate', { expiryDate: '2025-05-20' }], ['documentUrl', { documentUrl: 'javascript:alert(1)' }],
    ];
    for (const [field, change] of wrong) {
      const answer = await request(app).post(`/api/achievements${path}`).set(owner.auth).send({ ...award, ...change });
      expect([change, answer.status, answer.body.field]).toEqual([change, 400, field]);
    }
    expect(await listOf(path)).toEqual([]);
  });

  it('belong to the owner and the admins of that agency only', async () => {
    const { path } = await start();
    const [stranger, otherOwner] = await Promise.all([signInAs({ role: 'agent' }), signInAs({ role: 'agent' })]);
    await makeAgency(otherOwner);
    for (const who of [stranger, otherOwner]) {
      const answer = await send('post', path, who, award, { data: pdf, name: 'a.pdf', type: 'application/pdf' });
      expect(answer.status).toBe(403);
    }
    expect((await request(app).post(`/api/achievements${path}`).send(award)).status).toBe(401);
    expect(stored()).toEqual([]);
  });

  it('are no longer marked as checked once they are changed', async () => {
    const { owner, id, path } = await start();
    const staff = await signInAs({ role: 'admin' });
    const { id: name } = (await request(app).post(`/api/achievements${path}`).set(owner.auth).send(award)).body.achievement;
    expect((await request(app).post(`/api/achievements/verify/agency/${id}/${name}`).set(owner.auth)).status).toBe(403);
    expect((await request(app).post(`/api/achievements/verify/agency/${id}/${name}`).set(staff.auth)).body.achievement.isVerified).toBe(true);
    await request(app).put(`/api/achievements${path}/${name}`).set(owner.auth).send({ title: 'Something else' });
    expect(await listOf(path)).toMatchObject([{ title: 'Something else', isVerified: false }]);
  });
});

describe('the certificate of an achievement', () => {
  it('can be a PDF or a photo, opens for visitors, and goes when replaced or removed', async () => {
    const { owner, id, path } = await start();
    const added = await send('post', path, owner, award, { data: pdf, name: 'award.pdf', type: 'application/pdf' });
    expect(added.status).toBe(201);
    expect(added.body.achievement.hasFile).toBe(true);
    expect(JSON.stringify(added.body)).not.toContain('agencies/');
    expect(stored()).toEqual([expect.stringMatching(/^closed\/agencies\/.+\/documents\/achievements\/.+\/document\.pdf$/)]);

    const name = added.body.achievement.id;
    const open = () => request(app).get(`/api/achievements/document/agency/${id}/${name}`);
    const visitor = await open();
    expect(visitor.status).toBe(302);
    expect(visitor.headers.location).toMatch(/^https:\/\/storage\.example\.com\/closed\/agencies\/.+document\.pdf\?signed$/);

    // A change of the words keeps the file
    await send('put', `${path}/${name}`, owner, { title: 'Best agency of all' });
    expect((await open()).status).toBe(302);

    expect((await send('put', `${path}/${name}`, owner, award, { data: await png(), name: 'award.png', type: 'image/png' })).status).toBe(200);
    expect(stored()).toEqual([expect.stringMatching(/original\.jpg$/)]);
    expect((await open()).headers.location).toContain('original.jpg');

    await send('put', `${path}/${name}`, owner, { documentUrl: '' });
    expect(await listOf(path)).toMatchObject([{ hasFile: false }]);
    expect(stored()).toEqual([]);
    expect((await open()).status).toBe(404);

    await send('put', `${path}/${name}`, owner, {}, { data: pdf, name: 'award.pdf', type: 'application/pdf' });
    expect(stored()).toHaveLength(1);
    await request(app).delete(`/api/achievements${path}/${name}`).set(owner.auth);
    expect(stored()).toEqual([]);
  });

  it('is refused when it is not what it says, and leaves no file when the rest is wrong', async () => {
    const { owner, path } = await start();
    const page = { data: Buffer.from('<html><script>alert(1)</script></html>'), name: 'award.pdf', type: 'application/pdf' };
    expect((await send('post', path, owner, award, page)).status).toBe(400);
    expect((await send('post', path, owner, award, { ...page, name: 'a.html', type: 'text/html' })).status).toBe(400);
    expect((await send('post', path, owner, award, { data: Buffer.concat([pdf, Buffer.alloc(10 * 1024 * 1024)]), name: 'a.pdf', type: 'application/pdf' })).status).toBe(413);
    expect((await send('post', path, owner, { ...award, title: '' }, { data: pdf, name: 'a.pdf', type: 'application/pdf' })).status).toBe(400);
    expect(stored()).toEqual([]);
    expect(await listOf(path)).toEqual([]);
  });

  it('stays with the agency when whoever uploaded it closes their account; an agent\'s own does not', async () => {
    const { owner, path } = await start();
    const file = { data: pdf, name: 'a.pdf', type: 'application/pdf' };
    await send('post', path, owner, award, file);
    expect((await send('post', '/user', owner, award, file)).status).toBe(201);
    expect(await listOf(`/user/${owner.id}`)).toMatchObject([{ hasFile: true }]);
    await deleteUserPersonalMedia(owner.id);
    expect((await MediaAsset.find({ kind: 'achievement' }).lean()).map(({ key }) => key.split('/')[0])).toEqual(['agencies']);
  });

  it('is for agents and agencies, not for a buyer', async () => {
    expect((await send('post', '/user', await signInAs({ role: 'buyer' }), award)).status).toBe(403);
  });
});
