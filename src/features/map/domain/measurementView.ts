/** Where a list of saved measurements sits on the map, and how much of the plan's allowance it uses. */

interface Point { lat: number; lng: number }

/** The average of the points (a measurement's numbered marker sits here). */
export const averagePoint = (points: Point[]): [number, number] => [
  points.reduce((sum, p) => sum + p.lat, 0) / points.length,
  points.reduce((sum, p) => sum + p.lng, 0) / points.length,
];

/** The map's first centre: the average of every point, else the middle of the Balkans. */
export const measurementsCenter = (measurements: { points: Point[] }[]): [number, number] => {
  if (measurements.length === 0) return [42.0, 21.0]; // Default Balkans
  const allPoints = measurements.flatMap(m => m.points);
  if (allPoints.length === 0) return [42.0, 21.0];
  return averagePoint(allPoints);
};

/** The share of the allowance used, as a percentage capped at 100. */
export const usagePercent = (count: number, maxAllowed: number) => Math.min(100, (count / maxAllowed) * 100);
