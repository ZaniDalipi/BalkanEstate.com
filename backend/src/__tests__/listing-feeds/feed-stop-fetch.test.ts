/**
 * The owner can stop a fetch that is running: the job ends at once (the page
 * stops showing progress), the work stops before its next request, and how
 * far it got is kept so the feed offers to continue — unlike deleting a
 * feed, which keeps nothing.
 */

import { Types } from 'mongoose';
import type { Request, Response } from 'express';
import ListingSource from '../../modules/property-feeds/infrastructure/models/ListingSource';
import { stopPreview } from '../../modules/property-feeds/presentation/userListingSourceController';
import { getPreviewJob, isPreviewRunning, previewWithCheckpoint, startPreviewJob } from '../../modules/property-feeds/application/listingPreviewJobs';
import { createJobStore } from '../../infrastructure/jobs/backgroundJobs';
import { FETCH_STOPPED_CODE, JOB_CANCELLED_CODE, isJobCancelled, throwIfCancelled } from '../../infrastructure/jobs/jobCancellation';
import { resumeStateOf } from '../../modules/property-feeds/domain/resumeState';
import * as previewService from '../../modules/property-feeds/application/listingPreviewService';
import type { PreviewResult } from '../../modules/property-feeds/application/listingPreviewService';

const call = async (handler: (req: Request, res: Response) => Promise<void>, req: unknown) => {
  const out: { status: number; body?: unknown } = { status: 200 };
  const res = {
    status(code: number) { out.status = code; return this; },
    json(body: unknown) { out.body = body; return this; },
  } as unknown as Response;
  await handler(req as Request, res);
  return out;
};
const tick = () => new Promise((r) => setTimeout(r, 5));
const waitFor = async (check: () => Promise<boolean>, tries = 100) => {
  for (let i = 0; i < tries; i++) {
    if (await check()) return;
    await tick();
  }
  throw new Error('condition not met');
};

describe('stopping vs deleting', () => {
  it('fails the job with a code that says why, and aborts its signal with that reason', () => {
    const store = createJobStore<number, string>(() => 0);
    let seen: AbortSignal | undefined;
    const job = store.start('src', 'u', (_update, signal) => {
      seen = signal;
      return new Promise<string>(() => undefined);
    });
    expect(store.cancel('src', 'stopped')).toBe(1);
    expect(store.get(job.jobId, 'u', 'src')).toMatchObject({ status: 'failed', errorCode: FETCH_STOPPED_CODE });

    let thrown: unknown;
    try { throwIfCancelled(seen); } catch (err) { thrown = err; }
    expect(thrown).toMatchObject({ code: FETCH_STOPPED_CODE });
    expect(isJobCancelled(thrown)).toBe(true);

    const other = store.start('src2', 'u', () => new Promise<string>(() => undefined));
    store.cancel('src2');
    expect(store.get(other.jobId, 'u', 'src2')).toMatchObject({ errorCode: JOB_CANCELLED_CODE });
  });
});

describe('POST /:id/preview/stop', () => {
  afterEach(() => jest.restoreAllMocks());

  it('stops the running fetch and keeps how far it got, to continue', async () => {
    const userId = new Types.ObjectId();
    const source = await ListingSource.create({
      userId, name: 'anem', slug: 'anem-stop', baseUrl: 'https://anem.example', adapterType: 'htmlScrape',
    });

    let pagesRead = 0;
    jest.spyOn(previewService, 'previewSource').mockImplementation(
      async (_src, _plan, onProgress, _cache, signal): Promise<PreviewResult> => {
        for (;;) {
          throwIfCancelled(signal);
          pagesRead++;
          onProgress?.(872, pagesRead);
          await tick();
        }
      }
    );

    const job = startPreviewJob(source, String(userId), { limit: 100, newOnly: true }, previewWithCheckpoint);
    await waitFor(async () => pagesRead > 1);

    const out = await call(stopPreview, { user: { _id: userId }, params: { id: String(source._id) } });
    expect(out).toEqual({ status: 200, body: { stopped: 1 } });
    expect(getPreviewJob(job.jobId, String(userId), String(source._id))).toMatchObject({
      status: 'failed', errorCode: FETCH_STOPPED_CODE,
    });
    expect(isPreviewRunning(String(source._id))).toBe(false);

    const stoppedAt = pagesRead;
    await waitFor(async () => (await ListingSource.findById(source._id))?.lastFetch?.status === 'failed');
    expect(pagesRead).toBeLessThanOrEqual(stoppedAt + 1);

    const saved = await ListingSource.findById(source._id);
    const resume = resumeStateOf(saved?.lastFetch, { fetching: false, importing: false }, 0);
    expect(resume.fetch).toMatchObject({ status: 'failed', limit: 100, newOnly: true });
  });

  it('answers 0 when nothing runs, and 404 for someone else’s feed', async () => {
    const owner = new Types.ObjectId();
    const source = await ListingSource.create({
      userId: owner, name: 'idle', slug: 'idle-stop', baseUrl: 'https://idle.example', adapterType: 'htmlScrape',
    });
    expect(await call(stopPreview, { user: { _id: owner }, params: { id: String(source._id) } }))
      .toEqual({ status: 200, body: { stopped: 0 } });
    const stranger = await call(stopPreview, { user: { _id: new Types.ObjectId() }, params: { id: String(source._id) } });
    expect(stranger.status).toBe(404);
  });
});
