import { RENT_DEFAULTS, useListingsPage } from '@/src/features/search/search.page';

/** The rent page's search. Phones open on the map (e.g. when navigating in from the sidebar). */
export const useRentalSearch = () => useListingsPage({ defaults: RENT_DEFAULTS, opensOn: 'map' });
