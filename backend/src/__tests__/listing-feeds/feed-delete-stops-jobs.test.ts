/**
 * Deleting a feed stops its fetch and import at once: the job is failed
 * straight away (the page stops showing progress), and the work stops before
 * its next request instead of reading the rest of the site.
 */

import { Types } from 'mongoose';
import type { Request, Response } from 'express';
import ListingSource from '../../modules/property-feeds/infrastructure/models/ListingSource';
import FeedPageCache from '../../modules/property-feeds/infrastructure/models/FeedPageCache';
import { remove } from '../../modules/property-feeds/presentation/userListingSourceController';
import { getPreviewJob, isPreviewRunning, startPreviewJob, previewWithCheckpoint } from '../../modules/property-feeds/application/listingPreviewJobs';
import { createJobStore } from '../../infrastructure/jobs/backgroundJobs';
import { walkPages } from '../../modules/property-feeds/infrastructure/adapters/pagination/walkPages';
import { isJobCancelled, JOB_CANCELLED_CODE } from '../../infrastructure/jobs/jobCancellation';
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

describe('job store cancel', () => {
  it('fails the running job at once, aborts its signal, and ignores how it settles later', async () => {
    const store = createJobStore<number, string>(() => 0);
    let seen: AbortSignal | undefined;
    let finish: (v: string) => void = () => undefined;
    const job = store.start('src', 'u', (_update, signal) => {
      seen = signal;
      return new Promise<string>((resolve) => { finish = resolve; });
    });

    expect(store.cancel('src')).toBe(1);
    expect(seen?.aborted).toBe(true);
    expect(store.get(job.jobId, 'u', 'src')).toMatchObject({ status: 'failed', errorCode: JOB_CANCELLED_CODE });
    expect(store.isRunning('src')).toBe(false);

    finish('late result');
    await tick();
    expect(store.get(job.jobId, 'u', 'src')?.status).toBe('failed');
    // The same feed can be fetched again right away.
    expect(store.start('src', 'u', async () => 'again').jobId).not.toBe(job.jobId);
  });
});

describe('walkPages', () => {
  it('reads no further page once cancelled', async () => {
    const controller = new AbortController();
    const load = jest.fn(async (_url: string, pageNo: number) => {
      if (pageNo === 2) controller.abort();
      return { items: [`a${pageNo}`, `b${pageNo}`], nextUrl: `https://x/?p=${pageNo + 1}` };
    });
    const walk = walkPages({ firstUrl: 'https://x/', maxPages: 50, load, keyOf: (i: string) => i, signal: controller.signal });
    expect(isJobCancelled(await walk.catch((e: unknown) => e))).toBe(true);
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe('deleting a feed', () => {
  it('stops its running fetch right away', async () => {
    const userId = new Types.ObjectId();
    const source = await ListingSource.create({
      userId, name: 'anem', slug: 'anem-delete', baseUrl: 'https://anem.example', adapterType: 'htmlScrape',
    });

    // A long fetch: reads one listing page per tick until it is told to stop.
    let pagesRead = 0;
    const spy = jest.spyOn(previewService, 'previewSource').mockImplementation(
      async (_src, _plan, onProgress, pageCache, signal): Promise<PreviewResult> => {
        for (;;) {
          if (signal?.aborted) throw Object.assign(new Error('stopped'), { code: JOB_CANCELLED_CODE });
          pagesRead++;
          await pageCache?.put(`https://anem.example/l/${pagesRead}`, '<html>listing</html>');
          onProgress?.(872, pagesRead);
          await tick();
        }
      }
    );

    const job = startPreviewJob(source, String(userId), { limit: 50, newOnly: true }, previewWithCheckpoint);
    await tick(); await tick(); await tick();
    expect(pagesRead).toBeGreaterThan(0);

    const out = await call(remove, { user: { _id: userId }, params: { id: String(source._id) } });
    expect(out.status).toBe(200);

    expect(getPreviewJob(job.jobId, String(userId), String(source._id))).toMatchObject({
      status: 'failed', errorCode: JOB_CANCELLED_CODE,
    });
    expect(isPreviewRunning(String(source._id))).toBe(false);
    const stoppedAt = pagesRead;
    await tick(); await tick(); await tick();
    expect(pagesRead).toBeLessThanOrEqual(stoppedAt + 1);
    expect(await FeedPageCache.countDocuments({ source: source._id })).toBe(0);
    spy.mockRestore();
  });
});
