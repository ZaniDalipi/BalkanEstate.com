import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import type { ElasticGalleryAction, ElasticGalleryItem } from './elasticGalleryTypes';
import { TEXT_SHADOW } from './galleryStyles';
import { PanelPhoto } from './PanelPhoto';
import { PanelContent } from './PanelContent';
import { PanelCollapsedLabel } from './PanelCollapsedLabel';

interface ElasticPanelProps {
    item: ElasticGalleryItem;
    index: number;
    isActive: boolean;
    isBroken: boolean;
    priority: boolean;
    actions: ElasticGalleryAction[];
    defaultAction?: ElasticGalleryAction;
    onExpand: (id: string) => void;
    onBroken: (id: string) => void;
}

/** One panel: expands on hover, focus or a tap; a click on the expanded one runs the default action. */
export function ElasticPanel({ item, index, isActive, isBroken, priority, actions, defaultAction, onExpand, onBroken }: ElasticPanelProps) {
    /*
     * Priority follows the panel that starts expanded, not the one
     * expanded right now: a fetch priority is read when the request
     * is queued, and by the time a visitor hovers a sliver its photo
     * has long since been asked for.
     */
    const isLeadPanel = index === 0;
    const expand = () => onExpand(item.id);
    // Touch has no hover, but a touchstart still dispatches
    // `pointerenter` with `pointerType: 'touch'` on whatever
    // panel the finger lands on. Left unfiltered, every scroll
    // gesture that starts (or passes through, on some browsers)
    // a different panel re-expands it, so the gallery keeps
    // reshuffling under the visitor's thumb while they are just
    // trying to scroll past it. Only a real hover — mouse or pen
    // — should drive expansion; touch already has its own
    // expand path via the tap/focus handlers on the button below.
    const handlePointerEnter = (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') expand();
    };

    /*
     * A click on the panel: expand it, or — when it is already the
     * expanded one and the caller named a default — run that
     * action. With hover-to-expand on a mouse, `pointerenter`
     * lands before the click, so a desktop visitor gets the
     * one-click behaviour they expect from a photo; a touch
     * visitor, who has no hover, still spends their first tap
     * expanding.
     */
    const handleClick = () => {
        if (isActive && defaultAction) defaultAction.onSelect(item);
        else expand();
    };

    const panelName = item.subtitle ? `${item.title}, ${item.subtitle}` : item.title;

    return (
        <div
            onPointerEnter={handlePointerEnter}
            className={cn(
                'relative overflow-hidden rounded-2xl bg-neutral-900',
                // Only the flex basis animates; the dimming is an
                // overlay's opacity, which composites just as cheaply.
                'transition-[flex-grow] duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] motion-reduce:transition-none',
                isActive ? 'flex-[4]' : 'flex-[1]',
            )}
        >
            <PanelPhoto
                item={item}
                isActive={isActive}
                isLeadPanel={isLeadPanel}
                isBroken={isBroken}
                priority={priority}
                onBroken={() => onBroken(item.id)}
            />

            {/*
              * Dimming is an overlay rather than a `brightness`
              * filter on the panel: a filter applies to the whole
              * subtree, so it dimmed the city name along with the
              * photo and left the collapsed labels grey on grey.
              */}
            <div
                className={cn(
                    'absolute inset-0 bg-black transition-opacity duration-700 motion-reduce:transition-none',
                    isActive ? 'opacity-0' : 'opacity-45',
                )}
            />

            {/* Readability scrim under the labels. Present on every
                panel — the collapsed ones carry text too. */}
            <div
                className={cn(
                    'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent transition-[height] duration-700 motion-reduce:transition-none',
                    isActive ? 'h-2/3' : 'h-1/2',
                )}
            />

            {/*
              * The expand control: a full-bleed button behind the
              * content. Focus expands too, so a keyboard user sees
              * the panel they have landed on, and the action
              * buttons that then become reachable belong to it.
              */}
            <button
                type="button"
                onClick={handleClick}
                onFocus={expand}
                aria-current={isActive}
                /* The name says what pressing it does *now*: the
                   expanded panel navigates, a collapsed one only
                   expands. Announcing "Belgrade, Serbia" for both
                   would hide the difference from exactly the
                   visitors who cannot see the panel widen. */
                aria-label={isActive && defaultAction ? `${defaultAction.label} — ${panelName}` : panelName}
                className="absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            />

            {/* Photo credit — a small caption, not a claim about
                the panel's content, so it sits apart from the
                title/actions stack rather than inside it. Shown
                only while expanded: there is no room for it on a
                collapsed sliver, and a photo worth crediting is
                still worth crediting quietly. */}
            {item.credit && (
                <div
                    className={cn(
                        'pointer-events-none absolute right-3 top-3 z-20 max-w-[75%] truncate text-right text-[10px] font-medium text-white/70 transition-opacity duration-500 md:right-4 md:top-4 md:text-xs motion-reduce:transition-none',
                        TEXT_SHADOW,
                        isActive ? 'opacity-100 delay-200' : 'opacity-0',
                    )}
                >
                    {item.credit}
                </div>
            )}

            {/* Content sits above the expand control but lets
                pointer events through to it, except on the
                buttons, which are the only things that act. */}
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-end p-4 md:p-6">
                <PanelContent item={item} isActive={isActive} actions={actions} onExpand={expand} />

                {/* Collapsed label. `aria-hidden` because the expand
                    button already carries the same words as its
                    accessible name — a screen reader would
                    otherwise hear the city twice per panel. */}
                <PanelCollapsedLabel title={item.title} isActive={isActive} />
            </div>
        </div>
    );
}
