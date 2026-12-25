import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import type { ElasticGalleryProps } from './elastic-gallery/elasticGalleryTypes';
import { useElasticGallery } from './elastic-gallery/useElasticGallery';
import { ElasticPanel } from './elastic-gallery/ElasticPanel';

export type { ElasticGalleryItem, ElasticGalleryAction, ElasticGalleryProps } from './elastic-gallery/elasticGalleryTypes';

/**
 * Accordion gallery: the active panel expands to take four times the width of
 * its siblings, the rest collapse into labelled slivers.
 *
 * Presentational by design — no data fetching, no routing, no translation
 * lookups. It renders the items it is handed and reports which action was
 * pressed on which item.
 *
 * Interaction model:
 *
 * - hover, focus, or a tap on a *collapsed* panel → expand it. Nothing navigates.
 * - a click on the *expanded* panel → its `defaultActionId` action, if the
 *   caller named one. The buttons stay: the default is a shortcut past them,
 *   not a replacement for them, and the alternative — rent — has no other way
 *   in.
 * - the buttons on the expanded panel → their own actions, always.
 *
 * The collapsed half of that is what makes this work on a touchscreen: a first
 * tap reveals a panel without also committing to it, and only a second tap on
 * the panel a visitor can now see acts. Nothing navigates from a panel whose
 * photo was a sliver a moment ago.
 *
 * Each panel is a plain element with a full-bleed button behind its content,
 * rather than being a button itself — a button cannot legally contain the
 * action buttons, and nesting them breaks keyboard and screen-reader
 * behaviour long before it breaks the markup.
 */
export function ElasticGallery({ items, actions, defaultActionId, label, priority = false, className }: ElasticGalleryProps) {
    const { activeId, defaultAction, brokenIds, setRequestedId, markBroken } = useElasticGallery(items, actions, defaultActionId);

    if (items.length === 0) return null;

    return (
        <div
            role="group"
            aria-label={label}
            className={cn(
                'mx-auto flex h-[460px] w-full max-w-6xl flex-col gap-2 md:h-[560px] md:flex-row md:gap-4',
                className,
            )}
        >
            {items.map((item, index) => (
                <ElasticPanel
                    key={item.id}
                    item={item}
                    index={index}
                    isActive={item.id === activeId}
                    isBroken={brokenIds.has(item.id)}
                    priority={priority}
                    actions={actions}
                    defaultAction={defaultAction}
                    onExpand={setRequestedId}
                    onBroken={markBroken}
                />
            ))}
        </div>
    );
}

export default ElasticGallery;
