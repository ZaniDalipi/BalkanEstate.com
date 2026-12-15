import { useCallback, useEffect, useRef, useState } from 'react';
import { COLORS, WIDTHS, drawStroke, type Point, type Stroke } from './annotation';

/**
 * Drawing on the photo: the strokes, the pen, the canvas that shows them, and the
 * annotated image (the photo fitted like `object-contain` on black, with the strokes)
 * for saving or sending.
 */
export function useAnnotationCanvas(imageElRef: React.RefObject<HTMLImageElement | null>) {
  const [annotateMode, setAnnotateMode] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<Stroke | null>(null);
  const [drawColor, setDrawColor] = useState(COLORS[0]);
  const [drawWidth, setDrawWidth] = useState(WIDTHS[1]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !annotateMode) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(s => drawStroke(ctx, s));
    if (activeStroke) drawStroke(ctx, activeStroke);
  }, [strokes, activeStroke, annotateMode]);

  const canvasPoint = (e: React.MouseEvent | React.TouchEvent): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const at = 'touches' in e ? (e.touches.length > 0 ? e.touches[0] : e.changedTouches[0]) : e;
    return { x: at.clientX - rect.left, y: at.clientY - rect.top };
  };

  const onDrawStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    isDrawingRef.current = true;
    const pt = canvasPoint(e);
    setActiveStroke({ points: [pt, pt], color: drawColor, width: drawWidth });
  };

  const onDrawMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const pt = canvasPoint(e);
    setActiveStroke(prev => (prev ? { ...prev, points: [...prev.points, pt] } : null));
  };

  const onDrawEnd = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setActiveStroke(prev => {
      if (prev && prev.points.length > 1) setStrokes(ss => [...ss, prev]);
      return null;
    });
  };

  const undo = useCallback(() => setStrokes(s => s.slice(0, -1)), []);
  const clear = useCallback(() => setStrokes([]), []);
  /** Leave annotate mode and drop the drawing (on a photo change). */
  const reset = useCallback(() => { setStrokes([]); setAnnotateMode(false); }, []);

  const buildAnnotatedCanvas = useCallback((): HTMLCanvasElement | null => {
    const canvas = canvasRef.current;
    const imgEl = imageElRef.current;
    if (!canvas || !imgEl) return null;
    const W = canvas.offsetWidth, H = canvas.offsetHeight;
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const ctx = off.getContext('2d')!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    try {
      const s = Math.min(W / imgEl.naturalWidth, H / imgEl.naturalHeight);
      const rw = imgEl.naturalWidth * s, rh = imgEl.naturalHeight * s;
      ctx.drawImage(imgEl, (W - rw) / 2, (H - rh) / 2, rw, rh);
    } catch (e) {
      console.error('Failed to draw image on canvas (may be cross-origin):', e);
    }
    strokes.forEach(stroke => drawStroke(ctx, stroke));
    return off;
  }, [strokes, imageElRef]);

  const download = useCallback(() => {
    const off = buildAnnotatedCanvas();
    if (!off) return;
    const a = document.createElement('a');
    a.download = 'annotated-property.jpg';
    a.href = off.toDataURL('image/jpeg', 0.92);
    a.click();
  }, [buildAnnotatedCanvas]);

  return {
    annotateMode, setAnnotateMode, strokes, drawColor, setDrawColor, drawWidth, setDrawWidth,
    canvasRef, isDrawingRef, onDrawStart, onDrawMove, onDrawEnd, undo, clear, reset,
    buildAnnotatedCanvas, download,
  };
}

export type AnnotationCanvas = ReturnType<typeof useAnnotationCanvas>;
