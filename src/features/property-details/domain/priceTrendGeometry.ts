import type { PriceHistoryEntry } from '@/src/shared/types';

/** The trend chart's drawing box (SVG units) and its padding for the axes. */
export const W = 700;
export const H = 240;
export const PAD = { top: 24, right: 16, bottom: 36, left: 68 };
export const PW = W - PAD.left - PAD.right;
export const PH = H - PAD.top - PAD.bottom;

export interface TrendPoint {
  x: number;
  y: number;
  entry: PriceHistoryEntry;
}

/**
 * The trend chart's points, line and area paths and axis ticks, with 3% headroom above and
 * below the prices; green when the last price is at or above the first.
 */
export function priceTrendGeometry(entries: PriceHistoryEntry[], locale?: string) {
  const prices = entries.map((e) => e.price);
  const minP = Math.min(...prices) * 0.97;
  const maxP = Math.max(...prices) * 1.03;
  const range = maxP - minP || 1;

  const pts: TrendPoint[] = entries.map((e, i) => ({
    x: PAD.left + (entries.length > 1 ? (i / (entries.length - 1)) * PW : PW / 2),
    y: PAD.top + PH - ((e.price - minP) / range) * PH,
    entry: e,
  }));

  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area =
    pts.length > 1
      ? `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${(PAD.top + PH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(PAD.top + PH).toFixed(1)} Z`
      : '';

  const yT = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    y: PAD.top + PH - t * PH,
    label: `€${Math.round(minP + (maxP - minP) * t).toLocaleString(locale)}`,
  }));

  const step = Math.max(1, Math.floor(pts.length / 5));
  const xT = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);

  const first = entries[0].price;
  const last = entries[entries.length - 1].price;

  return {
    points: pts,
    min: minP,
    max: maxP,
    yTicks: yT,
    xTicks: xT,
    linePath: line,
    areaPath: area,
    isOverall: last >= first,
  };
}
