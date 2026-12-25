import type React from 'react';

/**
 * The photo has to cover the panel, and `index.html` ships an unlayered
 * `img { height: auto }`. Tailwind v4 emits its utilities inside
 * `@layer utilities`, and any unlayered rule beats a layered one no matter how
 * specific the layered one is — so `h-full object-cover` loses that fight and
 * the photo renders at its natural height with the panel showing through
 * underneath. An inline style outranks both, which is why the sizing lives
 * here instead of in the class list.
 */
export const COVER_STYLE: React.CSSProperties = {
    height: '100%',
    width: '100%',
    objectFit: 'cover',
    maxWidth: 'none',
};

/** White text over an unknown photo needs its own contrast, not the photo's. */
export const TEXT_SHADOW = '[text-shadow:0_2px_10px_rgba(0,0,0,0.65)]';
