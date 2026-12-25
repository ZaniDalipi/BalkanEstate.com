/** The shadow time-lapse speeds, slowest first, and how each is labelled. */
export const TIMELAPSE_SPEEDS = ['slow', 'normal', 'fast', 'ultra'] as const;
export type TimelapseSpeedName = (typeof TIMELAPSE_SPEEDS)[number];

export const speedLabel = (s: TimelapseSpeedName) => (s === 'slow' ? '0.5x' : s === 'normal' ? '1x' : s === 'fast' ? '2x' : '4x');

/** The next speed, back to the slowest after the fastest. */
export const nextSpeed = (s: TimelapseSpeedName): TimelapseSpeedName =>
  TIMELAPSE_SPEEDS[(TIMELAPSE_SPEEDS.indexOf(s) + 1) % TIMELAPSE_SPEEDS.length];
