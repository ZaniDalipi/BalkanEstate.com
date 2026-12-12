/**
 * Keeps a Leaflet map sized to its box: one resize shortly after mount, then a
 * debounced one whenever the box changes size. Returns the cleanup.
 */
import type L from 'leaflet';

export const watchMapResize = (map: L.Map): (() => void) => {
    let resizeTimeout: ReturnType<typeof setTimeout> | null = null;
    const resize = () => {
        if (map && map.getContainer()) {
            map.invalidateSize({ pan: false }); // Don't pan, just resize
        }
    };
    const debouncedResize = () => {
        if (resizeTimeout) clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(resize, 150);
    };

    const resizeObserver = new ResizeObserver(debouncedResize);
    const container = map.getContainer();
    if (container) resizeObserver.observe(container);

    // Single initial resize after mount
    const initialResizeTimer = setTimeout(resize, 100);

    return () => {
        clearTimeout(initialResizeTimer);
        if (resizeTimeout) clearTimeout(resizeTimeout);
        if (container) {
            resizeObserver.unobserve(container);
            resizeObserver.disconnect();
        }
    };
};
