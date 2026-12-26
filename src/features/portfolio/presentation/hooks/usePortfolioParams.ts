import { useCallback } from 'react';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { PORTFOLIO_STATUSES, PORTFOLIO_TYPES, type PortfolioStatus, type PortfolioType } from '../../domain/portfolioView';

const PARSERS = {
  q: parseAsString.withDefault(''),
  page: parseAsInteger.withDefault(1),
  /** Absent: the first tab with something in it. */
  status: parseAsStringLiteral(PORTFOLIO_STATUSES),
  type: parseAsStringLiteral(PORTFOLIO_TYPES).withDefault('all'),
};

export interface PortfolioChange {
  q?: string | null;
  status?: PortfolioStatus | null;
  type?: PortfolioType | null;
}

/**
 * Where a visitor is in a portfolio, held by the link: coming back from a
 * property, or sharing the page, lands on the same listings. Turning pages is
 * not a step in history, so Back still leaves the profile in one go.
 */
export function usePortfolioParams() {
  const [params, setParams] = useQueryStates(PARSERS, { history: 'replace' });
  /** Another list: it starts at its first page. */
  const change = useCallback((next: PortfolioChange) => void setParams({ ...next, page: null }), [setParams]);
  const goTo = useCallback((page: number) => void setParams({ page: page > 1 ? page : null }), [setParams]);
  return { params, change, goTo };
}
