/**
 * comparison: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as ComparisonBar } from './presentation/components/ComparisonBar';
export { default as ComparisonModal } from './presentation/components/ComparisonModal';
export { MAX_COMPARED, isComparisonFull } from './domain/comparedList';
export { useComparedIds, useIsCompared, useCompareActions, compareActions, comparedIdsNow } from './presentation/hooks/useComparedHomes';
