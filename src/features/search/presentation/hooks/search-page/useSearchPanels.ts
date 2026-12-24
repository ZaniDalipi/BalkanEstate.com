import { useWarmMap } from '@/src/features/map';
import type { Filters } from '@/src/shared/types/models';
import { useDeferredMount } from '@/src/shared/hooks/useDeferredMount';
import { useSettledHidden } from '@/src/shared/hooks/useSettledHidden';
import { planPanels } from '../../../domain/panelHandoff';
import { useListCollapse } from '../../components/splitView/useListCollapse';
import { useViewSwitchGuard } from '../useViewSwitchGuard';
import { useListMemory } from '../useListMemory';

/** The panels' slide (420ms in src/index.css) plus a frame: nothing heavy happens before it ends. */
const PANEL_SLIDE_MS = 450;
/** After the leaving panel is torn down, before the arriving one is built: lets that commit paint. */
const PANEL_GAP_MS = 120;

/**
 * Which of the two expensive panels (list, map) is built, and when.
 *
 * - Split view (lg+): both are on screen, each mounted at idle, and the list can fold away.
 * - Phone / tablet: one at a time, with a List / Map switch. The panel leaving
 *   is torn down before the one arriving is built (`planPanels`): the list's
 *   photos beside a WebGL map are what get Safari to kill the tab.
 *   `useListMemory` brings the visitor back to the same card.
 * - If the last page in this tab was killed during a switch, it opens lighter:
 *   on the list, with the map built only when asked.
 */
export function useSearchPanels({ isMobile, isTablet, mobileView, filters }: {
  isMobile: boolean;
  isTablet: boolean;
  mobileView: 'list' | 'map';
  filters: Filters;
}) {
  const showSplitView = !isMobile && !isTablet;
  const showViewToggle = isMobile || isTablet;
  const listCollapse = useListCollapse(showSplitView);

  const { recovered, switched, beginSwitch } = useViewSwitchGuard();
  const shownView = recovered && !switched ? 'list' : mobileView;
  const isMapOnScreen = showSplitView || shownView === 'map';
  const deferredMap = useDeferredMount(!isMapOnScreen, { idle: !recovered });
  const isListOnScreen = showSplitView || shownView === 'list';
  const deferredList = useDeferredMount(!isListOnScreen);
  // Released once its slide away is over; gone a moment after that, when
  // the teardown has been committed and the other panel may be built.
  const listReleased = useSettledHidden(!isListOnScreen, PANEL_SLIDE_MS);
  const listGone = useSettledHidden(!isListOnScreen, PANEL_SLIDE_MS + PANEL_GAP_MS);
  const mapReleased = useSettledHidden(!isMapOnScreen, PANEL_SLIDE_MS);
  const mapGone = useSettledHidden(!isMapOnScreen, PANEL_SLIDE_MS + PANEL_GAP_MS);
  const { renderList, renderMap, listPending, mapPending } = planPanels({
    oneAtATime: showViewToggle,
    listWanted: isListOnScreen,
    mapWanted: isMapOnScreen,
    listReleased,
    listGone,
    mapReleased,
    mapGone,
    deferredList,
    deferredMap,
  });
  const listMemory = useListMemory(showViewToggle && !renderList, filters);
  // The map's code is its own chunk: fetch it at idle so the first tap on Map finds it ready.
  useWarmMap();

  return {
    showSplitView, showViewToggle, listCollapse, recovered, beginSwitch, shownView,
    mountList: renderList, mountMap: renderMap, listPending, mapPending, listReleased, listMemory,
  };
}
