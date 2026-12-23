/**
 * The corridor's shape per device band.
 *
 * Phones: seven cards from 18cqw to 134 — a step ratio of ~1.31, so the
 * ribbon stays solid, and nothing on screen is under about 50x70px, so every
 * card is a usable touch target. (Dropping to four bigger cards made it worse:
 * the steps grow ~1.96x and a gap opens through the middle.) `railBirth` stays
 * at its default: widening it buried the card behind the newest one.
 *
 * Tablets need their own middle setting; on the desktop geometry an 820px
 * touch screen got cards as small as 14x20px.
 *
 * Touch devices also run slower: a cursor is already on the card it clicks
 * and the corridor pauses under it, a finger has to travel and the card moves
 * on meanwhile.
 */
export function corridorGeometry(isMobile: boolean, isTouch: boolean) {
  const isTablet = isTouch && !isMobile;
  return {
    cards: isMobile ? 7 : isTouch ? 7 : 8,
    path: isMobile
      ? { cardRadius: 0.9, birthHeight: 23, exitHeight: 134, railExit: 42 }
      : isTablet
        ? { cardRadius: 0.9, birthHeight: 14, exitHeight: 90, railExit: 40 }
        : { cardRadius: 0.9, exitHeight: 50 },
    speed: isTouch ? 52 : 34,
    axis: isMobile ? 53 : 55,
  };
}
