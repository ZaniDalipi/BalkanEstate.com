process.env.SKIP_TEST_DB = 'true';
import express from 'express';
import request from 'supertest';
import sharp from 'sharp';
import { acceptFile, acceptFiles, fileTypeOf, setUploadScanner } from '..';
import { hasActiveParts } from '../domain/pdfCheck';
import { UPLOAD_POLICIES } from '../domain/uploadPolicies';

const picture = (format: 'jpeg' | 'png' | 'webp' | 'gif' | 'avif' | 'tiff') =>
  sharp({ create: { width: 8, height: 8, channels: 3, background: '#336699' } }).toFormat(format).toBuffer();
const PLAIN_PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF');

const app = express();
app.post('/photo', acceptFile('photo', 'photo'), (req: express.Request, res: express.Response) => { res.json({ size: req.file?.size ?? 0 }); });
app.post('/gallery', acceptFiles('residence', 'images', 2), (req: express.Request, res: express.Response) => { res.json({ count: (req.files as unknown[]).length }); });
app.post('/paper', acceptFile('document', 'paper'), (_req: express.Request, res: express.Response) => { res.json({ ok: true }); });
const send = (path: string, field: string, file: Buffer, contentType: string, filename = 'a.bin') =>
  request(app).post(path).attach(field, file, { filename, contentType });

afterEach(() => setUploadScanner(null));

describe('what a file is', () => {
  it.each(['jpeg', 'png', 'webp', 'gif', 'avif', 'tiff'] as const)('is read from a real %s', async (format) => {
    expect(fileTypeOf(await picture(format))).toBe(format);
  });

  it('is never SVG, HTML or a program', () => {
    for (const text of ['<svg xmlns="http://www.w3.org/2000/svg"/>', '<!doctype html><script>1</script>', '#EXTM3U\nfile:///etc/hosts', 'MZ', '']) {
      expect(fileTypeOf(Buffer.from(text))).toBeNull();
    }
    for (const { mimeTypes } of Object.values(UPLOAD_POLICIES)) expect(mimeTypes).not.toContain('image/svg+xml');
  });

  it('a PDF with something that acts on opening is noticed', () => {
    expect(hasActiveParts(PLAIN_PDF)).toBe(false);
    for (const part of ['/JavaScript', '/JS (x)', '/Launch', '/EmbeddedFile']) expect(hasActiveParts(Buffer.from(`%PDF-1.4 ${part} `))).toBe(true);
  });
});

describe('sending a file', () => {
  it('a photo gets through', async () => {
    const res = await send('/photo', 'photo', await picture('jpeg'), 'image/jpeg');
    expect([res.status, res.body.size > 0]).toEqual([200, true]);
  });

  it('something else that calls itself a photo does not', async () => {
    const res = await send('/photo', 'photo', Buffer.from('<html><script>1</script>'), 'image/png', 'photo.png');
    expect([res.status, res.body.code]).toEqual([400, 'IMAGE_TYPE']);
    expect((await send('/photo', 'photo', Buffer.from('<svg/>'), 'image/svg+xml')).status).toBe(400);
    expect((await send('/photo', 'photo', PLAIN_PDF, 'image/png')).status).toBe(400);
  });

  it('neither do too many or too big files', async () => {
    const png = await picture('png');
    const many = await request(app).post('/gallery').attach('images', png, 'a.png').attach('images', png, 'b.png').attach('images', png, 'c.png');
    expect([many.status, many.body.code]).toEqual([400, 'LIMIT_FILE_COUNT']);
    const big = await send('/photo', 'photo', Buffer.concat([png, Buffer.alloc(UPLOAD_POLICIES.photo.maxBytes)]), 'image/png');
    expect(big.body.code).toBe('LIMIT_FILE_SIZE');
  });

  it('every file of a gallery is checked', async () => {
    const res = await request(app).post('/gallery').attach('images', await picture('png'), 'a.png').attach('images', Buffer.from('nothing'), { filename: 'b.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
  });

  it('a paper may be a plain PDF, not one with a script', async () => {
    expect((await send('/paper', 'paper', PLAIN_PDF, 'application/pdf')).status).toBe(200);
    const res = await send('/paper', 'paper', Buffer.from('%PDF-1.4 /OpenAction /JavaScript (x)'), 'application/pdf');
    expect([res.status, res.body.code]).toEqual([422, 'FILE_REFUSED']);
  });
});

describe('a connected virus scanner', () => {
  it('has the last word, and says nothing about what it found', async () => {
    setUploadScanner(async () => ({ clean: false, finding: 'Test.Signature' }));
    const res = await send('/photo', 'photo', await picture('png'), 'image/png');
    expect([res.status, res.body.code]).toEqual([422, 'FILE_REFUSED']);
    expect(JSON.stringify(res.body)).not.toContain('Signature');
  });

  it('that does not answer means no file is taken', async () => {
    setUploadScanner(async () => { throw new Error('down'); });
    const res = await send('/photo', 'photo', await picture('png'), 'image/png');
    expect([res.status, res.body.code]).toEqual([503, 'FILE_CHECK_UNAVAILABLE']);
  });
});
