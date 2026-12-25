import { encodeId } from './idObfuscation';

/**
 * The page an alert email opens: the saved search it came from, map and all.
 * The site only knows encoded ids. Without one (a suggestion that no single
 * search produced) it is the list of saved searches.
 */
export const savedSearchUrl = (frontendUrl: string, searchId?: string): string =>
  searchId ? `${frontendUrl}/saved-searches/${encodeURIComponent(encodeId(searchId))}` : `${frontendUrl}/saved-searches`;
