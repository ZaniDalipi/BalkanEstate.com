import React from 'react';
import type { Property } from '@/src/shared/types/models';
import PropertyImage from '@/src/shared/components/ui/PropertyImage';
import { isNeighbourImage } from '../../../domain/villaCard';
import type { CardCarousel } from '../../hooks/card/useCardCarousel';

/** Cross-fade length for an image change, shared by the JS and the CSS. */
export const FADE_MS = 420;

interface Props {
    layers: (string | undefined)[];
    c: CardCarousel;
    property: Property;
    priority?: boolean;
    /** Sold or rented: the photos are greyed. */
    dimmed: boolean;
    alt: string;
}

/** The stacked gallery images with their cross-fade. */
const CardImageLayers: React.FC<Props> = (props) => {
    const { layers, c, property, priority, dimmed, alt } = props;
    return (
        <>
        {/* Parallax wrapper (hover zoom/shift). Images are stacked; the
            incoming one fades in ON TOP of the outgoing one, which is
            only dropped once that fade has finished. A symmetric
            cross-fade left both layers half-transparent mid-way and
            the dark backdrop showed through as a flicker. */}
        <div className="villa-img-wrap absolute inset-0">
            {layers.map((src, i) => {
                const active = i === c.imgIndex;
                // Mount the current image, everything already visited, and
                // the immediate neighbours, so arrows/swipes fade into an
                // image that is already decoded. The wrapper itself always
                // renders: the fade needs an element that was painted at
                // opacity 0 to animate from, otherwise a jump straight to a
                // far-away dot would pop instead of fade.
                const neighbour = isNeighbourImage(i, c.imgIndex, layers.length);
                const mounted = active || c.visited(i) || neighbour;
                return (
                    <div
                        key={`${src ?? 'placeholder'}-${i}`}
                        className="villa-img-layer absolute inset-0"
                        style={{
                            opacity: active ? 1 : 0,
                            zIndex: c.layerZ(i),
                            // Outgoing layers hold full opacity for the length
                            // of the fade and then cut out underneath the
                            // image that has just covered them.
                            transition: active
                                ? `opacity ${FADE_MS}ms ease-out`
                                : `opacity 0s linear ${FADE_MS}ms`,
                        }}
                        aria-hidden={!active}
                    >
                        {mounted && (
                            <PropertyImage
                                src={src ?? property.imageUrl}
                                alt={alt}
                                priority={priority && i === 0}
                                widths={[400, 640, 800]}
                                sizes="(max-width: 640px) 100vw, 50vw"
                                imgClassName={`object-cover w-full h-full ${dimmed ? 'grayscale opacity-70' : ''}`}
                            />
                        )}
                    </div>
                );
            })}
        </div>
        </>
    );
};

export default CardImageLayers;
