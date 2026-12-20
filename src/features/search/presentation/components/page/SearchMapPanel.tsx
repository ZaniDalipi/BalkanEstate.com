import React from 'react';
import { LazyMap as MapComponent, MapLoadingVeil } from '@/src/features/map';
import { splitMapPanelClass } from '@/src/shared/search/listCollapse';
import ListCollapseTab from '../splitView/ListCollapseTab';
import MapSearchDock from '../splitView/MapSearchDock';

/**
 * The map panel: behind the list on phones and tablets, the right side in
 * split view (55% at lg, 45% at xl, all of it with the list folded away).
 * The map veils itself until tiles and pins are drawn; while it waits for
 * the list to be let go, the same veil stands in, so the hand-over shows one
 * continuous loading state.
 */
const SearchMapPanel: React.FC<{
  showSplitView: boolean;
  collapsed: boolean;
  shown: boolean;
  mount: boolean;
  pending: boolean;
  mapProps: React.ComponentProps<typeof MapComponent>;
  isLoading: boolean;
  /** Split view: the search box for the map when the list is folded away. */
  dockSearch: React.ReactNode;
  /** Split view: the quick filters beside the map's search box. */
  dockExtras?: React.ReactNode;
  onReset: () => void;
  onToggleCollapse: () => void;
  listCount: number;
  /** Over the map, e.g. the draw hint. */
  children?: React.ReactNode;
}> = (p) => (
  <div className={`h-full w-full ${splitMapPanelClass(p.showSplitView, p.collapsed)} lg:flex-shrink-0 relative z-0 overflow-hidden landscape:w-full`}>
    <div className="search-map-stage absolute inset-0 overflow-hidden" data-shown={p.shown}>
      {p.mount && <MapComponent {...p.mapProps} busy={p.isLoading} />}
      <MapLoadingVeil covered={p.pending} busy={p.pending} />
    </div>
    {p.showSplitView && (
      <>
        <MapSearchDock shown={p.collapsed} onReset={p.onReset} extras={p.dockExtras}>{p.dockSearch}</MapSearchDock>
        <ListCollapseTab collapsed={p.collapsed} onToggle={p.onToggleCollapse} count={p.isLoading ? null : p.listCount} />
      </>
    )}
    {p.children}
  </div>
);

export default SearchMapPanel;
