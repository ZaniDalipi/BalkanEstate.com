/** The home page's stacked listing cards: their colours, price text, "new" rule and the room below the stack. */

/** At most this many cards are stacked. */
export const MAX_STACKED_CARDS = 6;

/** Each card's glow colour, in turn. */
export const CARD_COLORS = [
    'rgba(2, 82, 205, 0.7)',
    'rgba(139, 92, 246, 0.7)',
    'rgba(14, 165, 233, 0.7)',
    'rgba(16, 185, 129, 0.7)',
    'rgba(245, 158, 11, 0.7)',
    'rgba(239, 68, 68, 0.7)',
];

export const cardColor = (index: number) => CARD_COLORS[index % CARD_COLORS.length];

/** A card's price: $ for USD, else €, with the browser's digit grouping. */
export const formatCardPrice = (price: number, currency?: string) => {
    const symbol = currency === 'USD' ? '$' : '€';
    return `${symbol}${price.toLocaleString()}`;
};

/** Listed within the last seven days. */
export const isNewListing = (createdAt: number, now: number = Date.now()) => now - createdAt < 7 * 24 * 60 * 60 * 1000;

/**
 * The room left below the stack, in px: each card is nudged down by
 * `index * 25px` inside its sticky slot, so the deepest one hangs that far
 * past the last slot.
 */
export const stackBottomPadding = (count: number) => Math.max(0, Math.min(count, MAX_STACKED_CARDS) - 1) * 25 + 48;
