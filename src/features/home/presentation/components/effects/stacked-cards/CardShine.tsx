import React from 'react';

/** The glass shine along the top and, on desktop, over the details panel. */
export const CardShine: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
    return (
        <>
            {/* ── Top highlight line (liquid glass shine) ── */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: '5%',
                right: '5%',
                height: '1px',
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95) 30%, rgba(255,255,255,0.95) 70%, transparent)',
                zIndex: 10,
                pointerEvents: 'none'
            }} />

            {/* ── Glass refraction overlay on right panel ── */}
            {!isMobile && (
            <div style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: '55%',
                height: '50%',
                background: 'linear-gradient(160deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 40%, transparent 70%)',
                pointerEvents: 'none',
                zIndex: 5,
                borderRadius: '0 28px 0 0'
            }} />
            )}
        </>
    );
};
