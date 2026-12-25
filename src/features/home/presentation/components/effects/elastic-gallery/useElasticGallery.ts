import { useCallback, useMemo, useState } from 'react';
import type { ElasticGalleryAction, ElasticGalleryItem } from './elasticGalleryTypes';

/** Which panel is expanded, which photos failed, and the action a click on the expanded panel runs. */
export function useElasticGallery(items: ElasticGalleryItem[], actions: ElasticGalleryAction[], defaultActionId?: string) {
    const [requestedId, setRequestedId] = useState<string | null>(null);
    // Panels whose photo failed to load. Their labels still render over a
    // neutral background, so a dead image URL costs a photo, not a panel.
    const [brokenIds, setBrokenIds] = useState<ReadonlySet<string>>(() => new Set());

    /*
     * The active panel is derived, not stored: if `items` changes and the panel
     * an admin just removed was the active one, the fallback takes over in the
     * same render. Holding it in state alone would need an effect to repair it
     * and would paint one frame with nothing expanded.
     */
    const activeId = useMemo(() => {
        if (requestedId && items.some(item => item.id === requestedId)) return requestedId;
        return items[0]?.id ?? null;
    }, [items, requestedId]);

    /*
     * Resolved by id rather than by position: the caller orders its buttons for
     * the layout, and the one a panel click should run is a separate decision
     * from which one is drawn first. An id that matches nothing leaves the
     * panel expand-only, which is the safe way to fail.
     */
    const defaultAction = useMemo(
        () => (defaultActionId ? actions.find(action => action.id === defaultActionId) : undefined),
        [actions, defaultActionId],
    );

    const markBroken = useCallback((id: string) => {
        setBrokenIds(prev => {
            if (prev.has(id)) return prev;
            const next = new Set(prev);
            next.add(id);
            return next;
        });
    }, []);

    return { activeId, defaultAction, brokenIds, setRequestedId, markBroken };
}
