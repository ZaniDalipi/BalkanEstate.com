/**
 * The import job takes each listing off the queue once it is processed, so a
 * cut-off import leaves exactly the listings still to do.
 */

const runSourceMock = jest.fn();
jest.mock('../../modules/property-feeds/application/listingIngestService', () => ({
  runSource: (...args: unknown[]) => runSourceMock(...args),
}));

import ListingSource from '../../modules/property-feeds/infrastructure/models/ListingSource';
import { enqueueImport, loadImportQueue } from '../../modules/property-feeds/infrastructure/feedResume/importQueue';
import { getImportJob, startImportJob } from '../../modules/property-feeds/application/listingRunJobs';
import type { RawListing } from '../../modules/property-feeds/infrastructure/adapters/types';

const raw = (id: string): RawListing => ({ id, url: `https://x/${id}`, raw: { title: id } });
const waitFor = async (check: () => boolean | Promise<boolean>) => {
  for (let i = 0; i < 100 && !(await check()); i++) await new Promise((r) => setTimeout(r, 20));
};

it('leaves only the listings not reached when the import stops part-way', async () => {
  const source = await ListingSource.create({ name: 'q', slug: 'queue-job', baseUrl: 'https://q.example', adapterType: 'htmlScrape' });
  const raws = ['a', 'b', 'c', 'd'].map(raw);
  await enqueueImport(source._id, raws);

  // Two listings are processed, then the import dies.
  runSourceMock.mockImplementation(async (_src, opts: { onProgress: (p: unknown) => void }) => {
    opts.onProgress({ fetched: 4, processed: 1, imported: 1, updated: 0, failed: 0, currentItem: { id: 'a' } });
    opts.onProgress({ fetched: 4, processed: 2, imported: 1, updated: 0, failed: 1, currentItem: { id: 'b' } });
    throw new Error('database went away');
  });

  const job = startImportJob(source, 'u1', raws);
  await waitFor(() => getImportJob(job.jobId, 'u1', String(source._id))?.status === 'failed');
  await waitFor(async () => (await loadImportQueue(source._id)).length === 2);

  expect((await loadImportQueue(source._id)).map((r) => r.id)).toEqual(['c', 'd']);
});
