import { useCallback, useMemo } from 'react';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { PROPERTY_TYPES } from '@/src/shared/types/property.types';
import { LISTING_KINDS, LISTING_SORTS, LISTING_STATUSES, type ListingChoice } from '../domain/agencyListings';

const PARSERS = {
  status: parseAsStringLiteral(LISTING_STATUSES).withDefault('active'),
  kind: parseAsStringLiteral(LISTING_KINDS).withDefault('all'),
  page: parseAsInteger.withDefault(1),
  sort: parseAsStringLiteral(LISTING_SORTS).withDefault('newest'),
  q: parseAsString.withDefault(''),
  type: parseAsStringLiteral(PROPERTY_TYPES),
  minPrice: parseAsInteger,
  maxPrice: parseAsInteger,
  beds: parseAsInteger,
};

export type ChooseListings = (change: Partial<ListingChoice>) => void;

/**
 * Which of the agency's listings are shown, held by the link alone, so coming
 * back from a listing lands on the same page. Replaces the history entry: Back
 * leaves the agency instead of walking through its pages.
 */
export function useAgencyListingChoice(): { choice: ListingChoice; choose: ChooseListings } {
  const [values, setValues] = useQueryStates(PARSERS);
  const choice = useMemo<ListingChoice>(() => ({ ...values, page: Math.max(1, values.page) }), [values]);
  /** A different list starts from its first page. */
  const choose = useCallback<ChooseListings>(
    (change) => void setValues({ page: null, ...change }, { history: 'replace' }),
    [setValues],
  );
  return { choice, choose };
}
