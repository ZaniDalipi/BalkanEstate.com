import { useEffect, useMemo, useRef } from 'react';
import { initialFilters, type AiSearchQuery, type Property } from '@/src/shared/types/models';
import { filterProperties } from '@/src/shared/property/propertyUtils';
import { aiQueryToFilters } from '../../../domain/aiQueryToFilters';
import { useFeatureMatches } from '../useFeatureMatches';

/**
 * What the assistant's final search finds.
 *
 * - The search is applied once as it arrives, so the list and the map reload
 *   the right area even when the loaded listings don't cover it.
 * - Matches are the loaded listings that meet every criterion (never a near
 *   miss), at most 15; feature criteria are read from each whole listing on
 *   the server (see useFeatureMatches).
 * - When there are matches, the swipe deck opens.
 */
export function useAiMatches({ finalQuery, properties, onApplyFilters, openDeck }: {
  finalQuery: AiSearchQuery | null;
  properties: Property[];
  onApplyFilters: (query: AiSearchQuery) => void;
  openDeck: () => void;
}): Property[] {
  const appliedQueryRef = useRef<AiSearchQuery | null>(null);
  const applyRef = useRef(onApplyFilters);
  useEffect(() => { applyRef.current = onApplyFilters; });
  useEffect(() => {
    if (finalQuery && finalQuery !== appliedQueryRef.current) {
      appliedQueryRef.current = finalQuery;
      applyRef.current(finalQuery);
    }
  }, [finalQuery]);

  const finalFilters = useMemo(() => (finalQuery ? aiQueryToFilters(finalQuery) : null), [finalQuery]);
  const featureMatches = useFeatureMatches(finalFilters ?? initialFilters);
  const matched = useMemo(
    () => (finalFilters ? filterProperties(properties, finalFilters, { featureMatches }).slice(0, 15) : []),
    [finalFilters, properties, featureMatches],
  );

  const openRef = useRef(openDeck);
  useEffect(() => { openRef.current = openDeck; });
  useEffect(() => {
    if (matched.length > 0 && finalQuery) openRef.current();
  }, [matched, finalQuery]);

  return matched;
}
