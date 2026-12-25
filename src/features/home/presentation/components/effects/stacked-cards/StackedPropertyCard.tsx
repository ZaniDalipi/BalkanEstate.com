import React, { useRef } from 'react';
import type { StackedPropertyCardProps } from './stackedCardTypes';
import { useStackShrink } from '../useStackShrink';
import { CardGlassFrame } from './CardGlassFrame';
import { CardShine } from './CardShine';
import { CardImagePanel } from './CardImagePanel';
import { CardDetailsPanel } from './CardDetailsPanel';
import { CardTexture } from './CardTexture';

/** One sticky card: shrinks as the next one covers it (see useStackShrink). */
export const StackedPropertyCard: React.FC<StackedPropertyCardProps & { isMobile?: boolean }> = ({ property, index, totalCards, color, onClick, isMobile = false }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useStackShrink(containerRef, cardRef, index, totalCards);

    return (
        <div
            ref={containerRef}
            style={{
                // minHeight, not height: on mobile the card is auto-height, so a
                // long title or an extra spec row would otherwise grow past the
                // slot and get sliced off at the section edge.
                minHeight: isMobile ? '70vh' : '100vh',
                display: 'flex',
                // The card centres itself with `margin: auto` rather than
                // align/justify-content: when large text makes the card taller
                // than its slot, auto margins collapse to zero instead of pushing
                // the card up over the section header.
                position: 'sticky',
                top: 0
            }}
        >
            <div
                ref={cardRef}
                onClick={onClick}
                style={{
                    position: 'relative',
                    width: isMobile ? '92%' : '75%',
                    maxWidth: '960px',
                    // minHeight on desktop too: with browser zoom or a large text
                    // setting the details panel needs more room than 480px.
                    height: 'auto',
                    minHeight: isMobile ? undefined : '480px',
                    margin: 'auto',
                    borderRadius: isMobile ? '20px' : '28px',
                    isolation: 'isolate',
                    // No upward nudge on mobile: a tall (zoomed) card starts at the
                    // top of its slot, and -5vh would lift it into the header.
                    top: isMobile ? `${index * 25}px` : `calc(-5vh + ${index * 25}px)`,
                    transformOrigin: 'top',
                    cursor: 'pointer'
                }}
            >
                {/* Liquid glass border glow; outer soft shadow for depth */}
                <CardGlassFrame color={color} isMobile={isMobile} />

                {/* Main Card — liquid glass surface */}
                <div style={{
                    position: 'relative',
                    width: '100%',
                    minHeight: isMobile ? undefined : '480px',
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    borderRadius: isMobile ? '20px' : '28px',
                    background: `linear-gradient(
                        145deg,
                        #ffffff,
                        #fdfdfe 40%,
                        #f8fafc 100%
                    )`,
                    border: '1px solid rgba(255, 255, 255, 0.6)',
                    boxShadow: `
                        inset 0 1px 0 rgba(255, 255, 255, 0.9),
                        inset 0 -1px 0 rgba(255, 255, 255, 0.3),
                        0 1px 3px rgba(0, 0, 0, 0.04)
                    `,
                    overflow: 'hidden'
                }}>
                    <CardShine isMobile={isMobile} />

                    {/* ── Property Image ── */}
                    <CardImagePanel property={property} isMobile={isMobile} />

                    {/* ── Property Details (right panel) ── */}
                    <CardDetailsPanel property={property} isMobile={isMobile} />

                    <CardTexture isMobile={isMobile} />
                </div>
            </div>
        </div>
    );
};
