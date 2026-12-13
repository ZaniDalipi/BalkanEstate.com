/** Zoom & pan math for the polygon editor canvas (no DOM). */
export interface ViewState {
  zoom: number;
  tx: number;
  ty: number;
}

export interface Size {
  w: number;
  h: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;
export const ZOOM_STEP = 1.25;

export const clampZoom = (z: number, min = MIN_ZOOM, max = MAX_ZOOM): number => Math.min(max, Math.max(min, z));

/** The largest box of `aspect` (w/h) that fits inside `frame`. */
export const fitSize = (frame: Size, aspect: number): Size => {
  if (frame.w <= 0 || frame.h <= 0 || !(aspect > 0)) return { w: Math.max(0, frame.w), h: Math.max(0, frame.h) };
  return frame.w / frame.h > aspect ? { w: frame.h * aspect, h: frame.h } : { w: frame.w, h: frame.w / aspect };
};

/** Keep the content covering the frame when larger, centred when smaller. */
export const clampPan = (v: ViewState, frame: Size, base: Size): ViewState => {
  const sw = base.w * v.zoom;
  const sh = base.h * v.zoom;
  const tx = sw <= frame.w ? (frame.w - sw) / 2 : Math.min(0, Math.max(frame.w - sw, v.tx));
  const ty = sh <= frame.h ? (frame.h - sh) / 2 : Math.min(0, Math.max(frame.h - sh, v.ty));
  return { zoom: v.zoom, tx, ty };
};

/** Zoom to `nextZoom` keeping the content point under `anchor` (frame coords) fixed. */
export const zoomAround = (v: ViewState, anchor: { x: number; y: number }, nextZoom: number): ViewState => {
  const z = clampZoom(nextZoom);
  const k = z / v.zoom;
  return { zoom: z, tx: anchor.x - (anchor.x - v.tx) * k, ty: anchor.y - (anchor.y - v.ty) * k };
};
