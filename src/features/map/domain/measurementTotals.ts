import { calculateDistance, calculatePolygonArea, calculateTotalDistance, type MeasurementPoint } from './measureMath';

/**
 * How near the first point (in metres) a click closes the shape, smaller as the
 * map zooms in: about 50 m at zoom 15 and 5 m at zoom 21.
 */
export const closeThreshold = (zoom: number): number => Math.max(5, 100 / Math.pow(1.5, zoom - 15));

export interface MeasurementTotals {
  /** Along the drawn points. */
  totalDistance: number;
  /** The path back to the first point once the shape is closed, else the path. */
  perimeter: number;
  /** Only for a closed shape, else 0. */
  area: number;
  /** From the last point to the cursor while drawing, else 0. */
  previewDistance: number;
}

/** The numbers the tool shows for a drawing. */
export function measurementTotals(
  points: MeasurementPoint[],
  isPolygonClosed: boolean,
  cursorPosition: MeasurementPoint | null,
): MeasurementTotals {
  const totalDistance = calculateTotalDistance(points);
  const perimeter = isPolygonClosed
    ? totalDistance + (points.length > 1 ? calculateDistance(points[points.length - 1], points[0]) : 0)
    : totalDistance;
  const area = isPolygonClosed ? calculatePolygonArea(points) : 0;
  const previewDistance =
    !isPolygonClosed && points.length > 0 && cursorPosition
      ? calculateDistance(points[points.length - 1], cursorPosition)
      : 0;
  return { totalDistance, perimeter, area, previewDistance };
}

/** The line drawn while measuring: the points, then the cursor while the shape is open. */
export const previewPath = (
  points: MeasurementPoint[],
  isPolygonClosed: boolean,
  cursorPosition: MeasurementPoint | null,
): MeasurementPoint[] =>
  !isPolygonClosed && cursorPosition && points.length > 0 ? [...points, cursorPosition] : points;
