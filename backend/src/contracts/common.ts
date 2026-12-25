/** Small shapes several contracts share. See README.md. */

export const GENDERS = ['male', 'female', 'other'] as const;
/** Steers the generated avatar when a person never built their own. */
export type Gender = typeof GENDERS[number];

/** Where a photo is anchored in its frame: object-position percentages, 0–100. */
export interface ImagePositionDTO {
  x: number;
  y: number;
}
