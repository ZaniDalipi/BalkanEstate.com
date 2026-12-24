// Public API of the balkan-explorer feature. Re-exports only.
// The section itself is lazy: import it through BalkanExplorerSection.lazy.
export { ExplorerFallback } from './presentation/components/ExplorerFallback';
export { useExplorerShown } from './presentation/hooks/useExplorerShown';
export type { ExplorerNavigateOptions } from './presentation/hooks/useBalkanExplorer';
export { explorerSearchPath } from './presentation/explorerSearchPath';
export type { ExplorerFilters, ExplorerDeal, ExplorerPropertyType } from './domain/explorerTypes';
