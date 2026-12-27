import { useCallback } from 'react';
import { createParser, parseAsArrayOf, parseAsBoolean, parseAsNumberLiteral, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import {
  AGENT_EXPERIENCE,
  AGENT_PRICES,
  AGENT_RATINGS,
  AGENT_SEARCH_FIELDS,
  AGENT_SORTS,
  AGENT_SPECIALIZATIONS,
  type AgentSearch,
  type AgentSearchChange,
} from '../domain/agentSearch';
import { readPoint, writePoint } from '../domain/agentPlace';

const PARSERS = {
  q: parseAsString.withDefault(''),
  in: parseAsStringLiteral(AGENT_SEARCH_FIELDS).withDefault('all'),
  specialization: parseAsArrayOf(parseAsStringLiteral(AGENT_SPECIALIZATIONS.map(({ value }) => value))).withDefault([]),
  minRating: parseAsNumberLiteral(AGENT_RATINGS),
  minExperience: parseAsNumberLiteral(AGENT_EXPERIENCE),
  price: parseAsStringLiteral(AGENT_PRICES),
  licensed: parseAsBoolean.withDefault(false),
  sort: parseAsStringLiteral(AGENT_SORTS).withDefault('rating'),
  near: createParser({ parse: readPoint, serialize: writePoint, eq: (a, b) => writePoint(a) === writePoint(b) }),
  city: parseAsString.withDefault(''),
  area: parseAsString.withDefault(''),
  country: parseAsString.withDefault(''),
  inCountry: parseAsString.withDefault(''),
  inCity: parseAsString.withDefault(''),
};

/** The agent directory's search, held by the link alone. A choice is a step Back can undo. */
export function useAgentSearch() {
  const [search, setSearch]: [AgentSearch, ReturnType<typeof useQueryStates<typeof PARSERS>>[1]] = useQueryStates(PARSERS);
  const update = useCallback(
    (change: AgentSearchChange, history: 'push' | 'replace' = 'push') => void setSearch(change, { history }),
    [setSearch],
  );
  return { search, update };
}
