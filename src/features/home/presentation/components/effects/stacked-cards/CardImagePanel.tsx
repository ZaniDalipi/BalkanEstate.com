import React from 'react';
import { optimizeImageUrl, imageSrcSet } from '@/src/infrastructure/media/mediaConfig';
import type { PropertyCardData } from './stackedCardTypes';
import { CardBadges } from './CardBadges';
import { CardPrice } from './CardPrice';

/** The photo with its shade, badges and price. */
export const CardImagePanel: React.FC<{ property: PropertyCardData; isMobile: boolean }> = ({ property, isMobile }) => {
    return (
        <div style={{
            width: isMobile ? '100%' : '45%',
            aspectRatio: isMobile ? '16/10' : undefined,
            flexShrink: 0,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: isMobile ? '20px 20px 0 0' : '28px 0 0 28px'
        }}>
            <img
                src={optimizeImageUrl(property.imageUrl, { width: 800, quality: 'auto', format: 'auto' })}
                srcSet={imageSrcSet(property.imageUrl, [480, 800, 1200])}
                sizes="(max-width: 768px) 100vw, 45vw"
                alt={property.title || property.address}
                style={{
                    // Absolute, so the photo fills its box without its
                    // own height deciding how tall the card is.
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
                loading="eager"
                decoding="async"
                onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            />

            {/* Image gradient overlay */}
            <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '50%',
                background: 'linear-gradient(to top, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.1) 60%, transparent 100%)',
                pointerEvents: 'none'
            }} />

            {/* Badges row */}
            <CardBadges property={property} />

            {/* Price block */}
            <CardPrice property={property} />
        </div>
    );
};
