/**
 * Looking around inside a panorama. A panorama is the whole sphere unrolled:
 * its width is 360° (to the right is clockwise, seen from above) and its
 * height 180°. `heading` is a compass direction on the floor plan (clockwise
 * from its top), so it means the same in every room. All angles in degrees.
 */
export interface Look {
  heading: number;
  /** Up is positive. */
  pitch: number;
  /** The angle seen along the longer side of the screen. */
  fov: number;
}

export const DEFAULT_FOV = 92;
export const MIN_FOV = 40;
export const MAX_FOV = 105;
/** Straight up and down the view would spin; stop just short. */
const MAX_PITCH = 85;

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export const normalizeAngle = (angle: number): number => ((angle % 360) + 360) % 360;
/** From −180 to 180: which way round is shorter, and by how much. */
export const signedAngle = (angle: number): number => {
  const a = normalizeAngle(angle);
  return a > 180 ? a - 360 : a;
};

export const clampLook = (look: Look): Look => ({
  heading: normalizeAngle(look.heading),
  pitch: Math.min(MAX_PITCH, Math.max(-MAX_PITCH, look.pitch)),
  fov: Math.min(MAX_FOV, Math.max(MIN_FOV, look.fov)),
});

/** Half the picture's extent across and up, at distance 1: what `fov` means on this screen. */
export const viewExtent = (fov: number, width: number, height: number): { x: number; y: number } => {
  const long = Math.tan(rad(fov) / 2);
  return width >= height ? { x: long, y: (long * height) / width } : { x: (long * width) / height, y: long };
};

/** Degrees turned per pixel dragged, so the picture stays under the finger (exactly so in the middle). */
export const degreesPerPixel = (fov: number, width: number, height: number): number => deg(viewExtent(fov, width, height).x) / (Math.max(1, width) / 2);

/** Where a direction appears on the screen, in pixels, or null when it is behind the visitor or outside the picture. */
export const projectDirection = (heading: number, pitch: number, look: Look, width: number, height: number): { x: number; y: number } | null => {
  const turn = rad(heading - look.heading);
  const p = rad(pitch);
  const x = Math.cos(p) * Math.sin(turn);
  const up = Math.sin(p);
  const ahead = Math.cos(p) * Math.cos(turn);
  const tilt = rad(look.pitch);
  const y = up * Math.cos(tilt) - ahead * Math.sin(tilt);
  const z = up * Math.sin(tilt) + ahead * Math.cos(tilt);
  if (z < 0.05) return null;
  const extent = viewExtent(look.fov, width, height);
  const sx = x / z / extent.x;
  const sy = y / z / extent.y;
  return Math.abs(sx) > 1 || Math.abs(sy) > 1 ? null : { x: ((sx + 1) / 2) * width, y: ((1 - sy) / 2) * height };
};

/** The angle seen from the left edge of the screen to the right one (the cone on the plan). */
export const horizontalFov = (fov: number, width: number, height: number): number => 2 * deg(Math.atan(viewExtent(fov, width, height).x));
