import { invalidateCache } from '../../../middleware/cache';

/** After a change that no request made: who is in an agency and what plan they have shows on public pages. */
export const forgetShownAgencies = async (): Promise<void> => {
  await Promise.all(['/api/agencies', '/api/agents'].map(invalidateCache));
};
