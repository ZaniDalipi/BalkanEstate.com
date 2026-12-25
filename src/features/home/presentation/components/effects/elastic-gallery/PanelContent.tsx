import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import type { ElasticGalleryAction, ElasticGalleryItem } from './elasticGalleryTypes';
import { TEXT_SHADOW } from './galleryStyles';

interface PanelContentProps {
    item: ElasticGalleryItem;
    isActive: boolean;
    actions: ElasticGalleryAction[];
    onExpand: () => void;
}

/** The expanded panel's subtitle, title and buttons (kept mounted but unreachable while collapsed). */
export function PanelContent({ item, isActive, actions, onExpand }: PanelContentProps) {
    return (
        <div
            className={cn(
                'flex flex-col gap-2 transition-all duration-500 motion-reduce:transition-none',
                isActive ? 'translate-y-0 opacity-100 delay-200' : 'translate-y-8 opacity-0',
            )}
        >
            {item.subtitle && (
                <span className={cn(
                    'w-fit rounded-full border border-white/40 bg-black/30 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md md:px-3 md:text-xs',
                    TEXT_SHADOW,
                )}>
                    {item.subtitle}
                </span>
            )}

            <h3 className={cn(
                'text-2xl font-bold uppercase leading-none text-white md:text-4xl lg:text-5xl',
                TEXT_SHADOW,
            )}>
                {item.title}
            </h3>

            <div className="mt-2 flex flex-wrap gap-2 md:mt-3">
                {actions.map(action => (
                    <button
                        key={action.id}
                        type="button"
                        // Collapsed panels keep their buttons
                        // mounted but out of reach, so a panel
                        // collapsing under the pointer cannot
                        // strand focus on a removed element.
                        tabIndex={isActive ? 0 : -1}
                        aria-hidden={!isActive}
                        onFocus={onExpand}
                        onClick={() => action.onSelect(item)}
                        className={cn(
                            'pointer-events-auto rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors md:text-sm',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                            isActive ? '' : 'pointer-events-none',
                            action.variant === 'secondary'
                                ? 'border border-white/50 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                                : 'bg-white text-slate-900 hover:bg-white/90',
                        )}
                    >
                        {action.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
