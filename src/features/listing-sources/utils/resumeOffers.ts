import type { FetchPlan, ResumeState } from '../api/listingSourceApi';

/** What a feed row offers to continue. */
export type ResumeOffer =
  | { kind: 'fetch'; status: 'running' | 'interrupted' | 'failed'; found: number; read: number; plan: FetchPlan }
  | { kind: 'import'; count: number };

/**
 * The offers for a row: a fetch that didn't finish (continued with the same
 * batch it was for) and approved listings not imported yet. Nothing while
 * the row is already fetching or importing.
 */
export const resumeOffers = (resume: ResumeState | undefined, busy: boolean): ResumeOffer[] => {
  if (!resume || busy) return [];
  const offers: ResumeOffer[] = [];
  const f = resume.fetch;
  if (f) {
    offers.push({
      kind: 'fetch',
      status: f.status,
      found: f.found,
      read: f.read,
      plan: { ...(f.limit ? { limit: f.limit } : {}), ...(f.newOnly ? { newOnly: true } : {}) },
    });
  }
  if (resume.importQueued > 0) offers.push({ kind: 'import', count: resume.importQueued });
  return offers;
};
