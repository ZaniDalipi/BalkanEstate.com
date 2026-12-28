/** Checks on a panorama before it is uploaded. The server checks everything again. */
export const PANORAMA_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_PANORAMA_BYTES = 25 * 1024 * 1024;
export const MIN_PANORAMA_WIDTH = 2048;
/** The largest size kept; also about the largest a phone's canvas can hold. */
export const MAX_PANORAMA_WIDTH = 5760;
const MIN_RATIO = 1.95;
const MAX_RATIO = 2.05;

export type PanoramaProblem = 'type' | 'size' | 'shape' | 'small';

export const panoramaTypeOk = (type: string): boolean => (PANORAMA_TYPES as readonly string[]).includes(type);

/** A whole sphere is twice as wide as high. */
export const panoramaSizeProblem = (width: number, height: number): Extract<PanoramaProblem, 'shape' | 'small'> | null => {
  const ratio = height > 0 ? width / height : 0;
  if (ratio < MIN_RATIO || ratio > MAX_RATIO) return 'shape';
  return width < MIN_PANORAMA_WIDTH ? 'small' : null;
};

/** Cameras save far more than is shown: such a picture is made smaller here, which also makes the upload quick. */
export const needsShrinking = (width: number, bytes: number): boolean => width > MAX_PANORAMA_WIDTH || bytes > MAX_PANORAMA_BYTES;
