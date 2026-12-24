/**
 * The feed list tells the page what an unfinished fetch or import left to
 * continue; "continue import" with nothing waiting says so instead of
 * starting an empty job.
 */

import { Types } from 'mongoose';
import type { Request, Response } from 'express';
import ListingSource from '../../modules/property-feeds/infrastructure/models/ListingSource';
import { list, resumeImport } from '../../modules/property-feeds/presentation/userListingSourceController';
import { enqueueImport } from '../../modules/property-feeds/infrastructure/feedResume/importQueue';

const call = async (handler: (req: Request, res: Response) => Promise<void>, req: Partial<Request>) => {
  const out: { status: number; body?: unknown } = { status: 200 };
  const res = {
    status(code: number) { out.status = code; return this; },
    json(body: unknown) { out.body = body; return this; },
  } as unknown as Response;
  await handler(req as Request, res);
  return out;
};

it('lists a cut-off fetch and the listings still to import', async () => {
  const userId = new Types.ObjectId();
  const now = new Date();
  const source = await ListingSource.create({
    userId, name: 'anem', slug: 'anem-resume', baseUrl: 'https://anem.example', adapterType: 'htmlScrape',
    lastFetch: { status: 'running', limit: 100, newOnly: true, found: 872, read: 340, startedAt: now, updatedAt: now },
  });
  await enqueueImport(source._id, [{ id: 'a', raw: {} }, { id: 'b', raw: {} }]);

  const out = await call(list, { user: { _id: userId } } as unknown as Partial<Request>);
  const [row] = (out.body as { sources: Array<{ resume: unknown }> }).sources;
  expect(row.resume).toEqual({
    fetch: { status: 'interrupted', found: 872, read: 340, limit: 100, newOnly: true },
    importQueued: 2,
  });
});

it('answers 409 when there is nothing left to import', async () => {
  const userId = new Types.ObjectId();
  const source = await ListingSource.create({
    userId, name: 'empty', slug: 'empty-resume', baseUrl: 'https://e.example', adapterType: 'htmlScrape',
  });
  const out = await call(resumeImport, { user: { _id: userId }, params: { id: String(source._id) } } as unknown as Partial<Request>);
  expect(out.status).toBe(409);
  expect(out.body).toMatchObject({ code: 'NOTHING_TO_RESUME' });
});
