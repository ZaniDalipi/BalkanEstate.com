/**
 * The arithmetic of the calculators' sliders: snapping to the step grid, where
 * a value sits on the track, where the thumb's centre is, and what a key does.
 * Pure: no DOM, no React. The track is `width` px wide and the thumb `thumb` px.
 */

/** Snap to the step grid, then trim float noise (0.1 steps → 0.30000000000000004). */
export function quantize(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, raw));
  if (!(step > 0)) return clamped;
  const snapped = min + Math.round((clamped - min) / step) * step;
  const decimals = (String(step).split('.')[1] || '').length;
  return Math.min(max, Math.max(min, decimals ? Number(snapped.toFixed(decimals)) : snapped));
}

/** The value as 0–100 of the track, 0 when the range is degenerate. */
export function percentOf(value: number, min: number, max: number): number {
  const span = max - min;
  return span > 0 && Number.isFinite(value)
    ? Math.min(100, Math.max(0, ((value - min) / span) * 100))
    : 0;
}

/**
 * Thumb centre = percent of the *usable* track (full width minus the thumb),
 * shifted right by half a thumb. Expressed as calc() so it stays correct at
 * any container width without measuring during render: the first paint uses
 * it, before a real px position is written.
 */
export function fallbackOffset(percent: number, thumbSize: number): string {
  const shift = ((50 - percent) / 100) * thumbSize;
  return thumbSize > 0
    ? `calc(${percent}% ${shift < 0 ? '-' : '+'} ${Math.abs(shift)}px)`
    : `${percent}%`;
}

/** Where a value sits on the track, 0–1. */
export function ratioOf(value: number, min: number, max: number): number {
  const range = max - min;
  return range > 0 && Number.isFinite(value) ? Math.min(1, Math.max(0, (value - min) / range)) : 0;
}

/** The thumb centre for a 0–1 position, in px from the track's left edge, to 0.01 px. */
export function trackPositionPx(ratio: number, width: number, thumb: number): number {
  const clamped = Math.min(1, Math.max(0, ratio));
  const px = thumb / 2 + clamped * Math.max(0, width - thumb);
  return Math.round(px * 100) / 100;
}

/** The thumb centre in px for a 0–1 position, as a press measures it (at least 1 px of travel). */
export function thumbCentrePx(ratio: number, width: number, thumb: number): number {
  return thumb / 2 + ratio * Math.max(1, width - thumb);
}

/**
 * The 0–1 position under a pointer at `clientX`, for a track starting at
 * `left`. `grabDelta` is how far off the thumb centre the drag started.
 */
export function ratioAtX(clientX: number, grabDelta: number, left: number, width: number, thumb: number): number {
  const usable = Math.max(1, width - thumb);
  const ratio = (clientX - grabDelta - left - thumb / 2) / usable;
  return Math.min(1, Math.max(0, ratio));
}

/**
 * The value a key moves to (before snapping), or null for keys a slider
 * ignores. Arrows move a step (a hundredth of the range without one), the
 * page keys a tenth, Home and End to the ends.
 */
export function keyTarget(key: string, value: number, min: number, max: number, step: number): number | null {
  const stride = step > 0 ? step : (max - min) / 100;
  const page = Math.max(stride, (max - min) / 10);
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp': return value + stride;
    case 'ArrowLeft':
    case 'ArrowDown': return value - stride;
    case 'PageUp': return value + page;
    case 'PageDown': return value - page;
    case 'Home': return min;
    case 'End': return max;
    default: return null;
  }
}
