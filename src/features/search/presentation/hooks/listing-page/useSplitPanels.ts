import { useDeferredMount } from '@/src/shared/hooks/useDeferredMount';
import { useSettledHidden } from '@/src/shared/hooks/useSettledHidden';
import { useListCollapse } from '../../components/splitView/useListCollapse';

/**
 * The list and the map side by side (split view) or one at a time (phone and
 * tablet, `mobileView`).
 *
 * - Split view only: the list can be folded away (`listCollapse`).
 * - Whatever is off screen is built at idle instead of in the commit a
 *   navigation lands in (`useDeferredMount`): the map behind the list, the
 *   cards behind the map.
 * - Once the list has slid away behind the map it stops rendering at all.
 */
export function useSplitPanels(showSplitView: boolean, mobileView: 'list' | 'map') {
    const listCollapse = useListCollapse(showSplitView);
    const isMapOnScreen = showSplitView || mobileView === 'map';
    const mountMap = useDeferredMount(!isMapOnScreen);
    const isListOnScreen = showSplitView || mobileView === 'list';
    const mountList = useDeferredMount(!isListOnScreen);
    const listSettledHidden = useSettledHidden(!isListOnScreen);
    return { listCollapse, mountMap, mountList, listSettledHidden };
}
