/** Pure geometry of the photo that flies from a card into the listing's gallery. */

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlightStart {
  transform: string;
  clipPath: string;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * How an element laid out at `target` must be transformed and clipped to look
 * exactly like the photo at `source`. It is scaled evenly (a photo is never
 * squashed) and whatever sticks out of the card's shape is clipped away.
 */
export function flightStart(source: Box, target: Box, radius: number): FlightStart {
  const scale = Math.max(source.width / target.width, source.height / target.height);
  const dx = source.left + source.width / 2 - (target.left + target.width / 2);
  const dy = source.top + source.height / 2 - (target.top + target.height / 2);
  const insetX = Math.max(0, (target.width - source.width / scale) / 2);
  const insetY = Math.max(0, (target.height - source.height / scale) / 2);
  return {
    transform: `translate3d(${round(dx)}px, ${round(dy)}px, 0) scale(${round(scale)})`,
    clipPath: `inset(${round(insetY)}px ${round(insetX)}px round ${round(radius / scale)}px)`,
  };
}

/** The transform that lays a photo filling `frame` over `photo` (the gallery zooms its photos in slightly). */
export function matchPhoto(frame: Box, photo: Box): string {
  if (photo.width <= 0 || frame.width <= 0) return 'none';
  const dx = photo.left + photo.width / 2 - (frame.left + frame.width / 2);
  const dy = photo.top + photo.height / 2 - (frame.top + frame.height / 2);
  return `translate3d(${round(dx)}px, ${round(dy)}px, 0) scale(${round(photo.width / frame.width)})`;
}

/** Whether any of `box` is on a screen of this size. */
export function isOnScreen(box: Box, screen: { width: number; height: number }): boolean {
  return box.left < screen.width && box.left + box.width > 0 && box.top < screen.height && box.top + box.height > 0;
}
