import React from 'react';

/** The frosted texture and the left edge's reflection. */
export const CardTexture: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
    return (
        <>
            {/* ── Frosted glass noise texture ── */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundImage: `
                            radial-gradient(circle at 25% 25%, rgba(255,255,255,0.06) 1px, transparent 1px),
                            radial-gradient(circle at 75% 75%, rgba(255,255,255,0.04) 1px, transparent 1px)
                        `,
                backgroundSize: '20px 20px, 30px 30px',
                pointerEvents: 'none',
                borderRadius: isMobile ? '20px' : '28px',
                opacity: 0.5,
                zIndex: 4
            }} />

            {/* ── Left edge liquid glass reflection ── */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '1.5px',
                height: '100%',
                background: 'linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.2) 40%, transparent 70%)',
                borderRadius: isMobile ? '20px 0 0 20px' : '28px 0 0 28px',
                pointerEvents: 'none',
                zIndex: 10
            }} />
        </>
    );
};
