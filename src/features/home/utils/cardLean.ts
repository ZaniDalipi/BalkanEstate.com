/**
 * A slight tilt for each card in a grid, so the cards look laid down by hand
 * rather than lined up: alternating direction, never more than 1.5°.
 * Tailwind classes written out in full so the build keeps them.
 */
const LEANS = ['-rotate-[1.5deg]', 'rotate-[1deg]', '-rotate-[0.75deg]', 'rotate-[1.25deg]', 'rotate-[0.75deg]', '-rotate-[1.25deg]', 'rotate-[1.5deg]', '-rotate-[1deg]'] as const;

export const cardLeanClass = (index: number): string => LEANS[((index % LEANS.length) + LEANS.length) % LEANS.length];
