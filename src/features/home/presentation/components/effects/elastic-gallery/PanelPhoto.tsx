import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import type { ElasticGalleryItem } from './elasticGalleryTypes';
import { COVER_STYLE } from './galleryStyles';

interface PanelPhotoProps {
    item: ElasticGalleryItem;
    isActive: boolean;
    isLeadPanel: boolean;
    isBroken: boolean;
    priority: boolean;
    onBroken: () => void;
}

/** The panel's photo (the lead panel's first when above the fold), or a plain shade once it failed to load. */
export function PanelPhoto({ item, isActive, isLeadPanel, isBroken, priority, onBroken }: PanelPhotoProps) {
    if (isBroken) return <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />;

    return (
        <img
            src={item.imageUrl}
            srcSet={item.imageSrcSet || undefined}
            sizes={
                (isActive ? item.imageSizes : item.imageSizesCollapsed || item.imageSizes) ||
                undefined
            }
            alt={item.alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority && isLeadPanel ? 'sync' : 'async'}
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore fetchpriority is a valid perf hint not yet in all TS lib defs
            fetchpriority={priority ? (isLeadPanel ? 'high' : 'low') : 'auto'}
            onError={onBroken}
            className={cn(
                'absolute inset-0 transition-transform duration-1000 motion-reduce:transition-none',
                isActive ? 'scale-100' : 'scale-110',
            )}
            style={
                item.placeholderUrl
                    ? {
                        ...COVER_STYLE,
                        backgroundImage: `url("${item.placeholderUrl}")`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }
                    : COVER_STYLE
            }
        />
    );
}
