import React from 'react';

/** Gold border that traces round the card on hover. */
const CardBorderTrace: React.FC<{ gradId: string }> = (props) => {
    const { gradId } = props;
    return (
        <>
        {/* ── Gold SVG border traces around the card on hover ──
            Inset by a pixel and drawn with a percentage-free rect: the old
            0.5%/99% box scaled with the card's width, so on a phone the
            trace sat several pixels off the actual rounded edge. */}
        <svg
            className="absolute inset-[1px] z-50 pointer-events-none"
            style={{ width: 'calc(100% - 2px)', height: 'calc(100% - 2px)' }}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%"   stopColor="#FFF0A0" />
                    <stop offset="30%"  stopColor="var(--color-villa-gold-bright)" />
                    <stop offset="60%"  stopColor="var(--color-villa-gold)" />
                    <stop offset="100%" stopColor="#FFF0A0" />
                </linearGradient>
            </defs>
            <rect
                x="0" y="0"
                width="100%" height="100%"
                rx="15" ry="15"
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth="1.5"
                pathLength={1}
                className="villa-border-trace"
            />
        </svg>
        </>
    );
};

export default CardBorderTrace;
