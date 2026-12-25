/**
 * Colour language shared by the calculator sliders.
 *
 * `ramp` paints the whole track from "bad" on the left to "good" on the right
 * and is revealed left-to-right, so the colour under the thumb always means the
 * same thing at the same position. `accent` is the current verdict — it drives
 * the thumb, its glow and the value bubble.
 *
 * Colour is never the only signal: every slider using this also renders the
 * value in text and a short label next to it.
 */
export interface SliderTone {
  /** Full-width positional gradient for the filled part of the track. */
  ramp: string;
  /** Solid colour for the thumb ring, glow and value bubble. */
  accent: string;
  /** Translucent form of `accent`, for the halo behind the track. */
  glow: string;
}

/**
 * Red → amber → green: "more of this is safer". The stops line up with the
 * deposit bands the mortgage calculator labels (under 10% risky, 10–20% fair,
 * 20%+ strong), so the colour at the thumb agrees with the words under it.
 */
export const RISK_RAMP =
  'linear-gradient(90deg, #EF4444 0%, #F97316 6%, #F59E0B 12%, #FACC15 16%, #A3E635 20%, #22C55E 28%, #059669 70%)';

export const TONE_BAD: Pick<SliderTone, 'accent' | 'glow'> = { accent: '#EF4444', glow: 'rgba(239,68,68,0.32)' };
export const TONE_WARN: Pick<SliderTone, 'accent' | 'glow'> = { accent: '#F59E0B', glow: 'rgba(245,158,11,0.32)' };
export const TONE_GOOD: Pick<SliderTone, 'accent' | 'glow'> = { accent: '#10B981', glow: 'rgba(16,185,129,0.32)' };

/** Fixed marker drawn on the track (e.g. the rent-vs-buy break-even year). */
export interface SliderTick {
  /** Position along the track, 0–100. */
  percent: number;
  /** Tooltip text — ticks carry meaning, so they always get one. */
  title: string;
}
