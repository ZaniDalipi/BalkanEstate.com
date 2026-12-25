import React from 'react';

/** The glow around the card and its soft shadow. */
export const CardGlassFrame: React.FC<{ color: string; isMobile: boolean }> = ({ color, isMobile }) => {
    return (
        <>
            {/* Liquid glass border glow */}
            <div
                style={{
                    position: 'absolute',
                    inset: '-2px',
                    borderRadius: isMobile ? '22px' : '30px',
                    background: `linear-gradient(
                            135deg,
                            ${color} 0%,
                            ${color.replace('0.7', '0.3')} 30%,
                            transparent 50%,
                            ${color.replace('0.7', '0.2')} 70%,
                            ${color} 100%
                        )`,
                    zIndex: -1,
                    opacity: 0.8
                }}
            />
            {/* Outer soft shadow for depth */}
            <div
                style={{
                    position: 'absolute',
                    inset: '-1px',
                    borderRadius: isMobile ? '21px' : '29px',
                    boxShadow: `
                            0 20px 60px -10px ${color.replace('0.7', '0.15')},
                            0 8px 24px -4px rgba(0, 0, 0, 0.06)
                        `,
                    zIndex: -2,
                    pointerEvents: 'none'
                }}
            />
        </>
    );
};
