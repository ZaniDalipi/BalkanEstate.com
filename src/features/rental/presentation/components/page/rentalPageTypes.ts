import type { useRentalSearch } from '../../hooks/useRentalSearch';

/** Everything the rentals page's search hook holds; the page parts read from it. */
export type RentalSearchState = ReturnType<typeof useRentalSearch>;
