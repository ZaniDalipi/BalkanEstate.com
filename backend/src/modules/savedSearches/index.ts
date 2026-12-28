/** Saved searches: what other code may use. */
export { matchesAmong, matchesFor, newestMatches } from './application/matchSavedSearch';
export { readNewSavedSearch, MAX_NAME } from './domain/newSavedSearch';
export { publicSavedSearch } from './domain/publicSavedSearch';
export { hasSeen, seenWith } from './domain/seenListings';
export { getSavedSearchCounts, getSavedSearchListings } from './presentation/resultsController';
export { saveSearch, savedSearchLimit } from './application/saveSearch';
