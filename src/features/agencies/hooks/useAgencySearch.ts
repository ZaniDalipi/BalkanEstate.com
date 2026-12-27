import { useCallback } from 'react';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { AGENCY_SHOWS, AGENCY_SORTS, type AgencySearch, type AgencySearchChange } from '../domain/agencySearch';

const PARSERS = {
  q: parseAsString.withDefault(''),
  show: parseAsStringLiteral(AGENCY_SHOWS).withDefault('all'),
  sort: parseAsStringLiteral(AGENCY_SORTS).withDefault('properties'),
  country: parseAsString.withDefault(''),
  city: parseAsString.withDefault(''),
};

/** The agency directory's search, held by the link alone. A choice is a step Back can undo. */
export function useAgencySearch() {
  const [values, setSearch] = useQueryStates(PARSERS);
  const search: AgencySearch = values;
  const update = useCallback(
    (change: AgencySearchChange, history: 'push' | 'replace' = 'push') => void setSearch(change, { history }),
    [setSearch],
  );
  return { search, update };
}
