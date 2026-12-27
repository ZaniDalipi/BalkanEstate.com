export type Point = { x: number; y: number };
export type Stroke = { points: Point[]; color: string; width: number };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isPoint = (value: unknown): value is Point => isRecord(value) && Number.isFinite(value.x) && Number.isFinite(value.y);

const isStroke = (value: unknown): value is Stroke =>
  isRecord(value) && typeof value.color === 'string' && Number.isFinite(value.width) && Array.isArray(value.points) && value.points.every(isPoint);

/** A drawing kept while the user signed in, or nothing when it is not one. */
export const readDrawing = (value: unknown): Stroke[] => (Array.isArray(value) && value.every(isStroke) ? value : []);

export const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke): void => {
  if (stroke.points.length < 2) return;
  ctx.beginPath();
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (const point of stroke.points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.stroke();
};
