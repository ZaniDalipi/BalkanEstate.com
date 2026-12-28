import http from 'http';
import { PHOTO_PORT } from './environment';

/** Keeps uploaded photos in memory, in place of the photo bucket. It knows just what the site asks of a bucket. */

interface Stored { body: Buffer; type: string }

const read = async (request: http.IncomingMessage): Promise<Buffer> => {
  const parts: Buffer[] = [];
  for await (const part of request) parts.push(part as Buffer);
  return Buffer.concat(parts);
};

const pathOf = (url = '/'): string => decodeURIComponent(url.split('?')[0]).replace(/^\/+/, '');

export const startPhotoStore = (): Promise<http.Server> => {
  const photos = new Map<string, Stored>();
  const server = http.createServer(async (request, response) => {
    const path = pathOf(request.url);
    if (request.method === 'PUT') {
      const copied = request.headers['x-amz-copy-source'];
      const from = typeof copied === 'string' ? photos.get(pathOf(copied)) : undefined;
      photos.set(path, from ?? { body: await read(request), type: request.headers['content-type'] ?? 'application/octet-stream' });
      response.writeHead(200, { ETag: '"1"' }).end(copied ? '<CopyObjectResult><ETag>"1"</ETag></CopyObjectResult>' : '');
      return;
    }
    if (request.method === 'POST') {
      const asked = (await read(request)).toString();
      for (const [, key] of asked.matchAll(/<Key>([^<]+)<\/Key>/g)) photos.delete(`${path.replace(/\/$/, '')}/${key}`);
      response.writeHead(200, { 'Content-Type': 'application/xml' }).end('<DeleteResult/>');
      return;
    }
    const found = photos.get(path) ?? photos.get(`photos/${path}`);
    if (!found) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'Content-Type': found.type, 'Access-Control-Allow-Origin': '*', 'Cross-Origin-Resource-Policy': 'cross-origin' }).end(found.body);
  });
  return new Promise((resolve, reject) => { server.once('error', reject).listen(PHOTO_PORT, '127.0.0.1', () => resolve(server)); });
};
