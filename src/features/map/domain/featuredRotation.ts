/** Moving through the promoted listings on the map: the next and previous position, wrapping round. */

export const nextFeaturedIndex = (current: number, count: number) => (current + 1) % count;

export const prevFeaturedIndex = (current: number, count: number) => (current === 0 ? count - 1 : current - 1);
