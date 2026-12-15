import { useCallback, useRef, useState } from 'react';
import { distance, followPivot, midpoint, type Point } from '../../../domain/panZoomMath';
import type { PlanView, View } from './usePlanView';

interface Options {
  containerRef: React.RefObject<HTMLDivElement>;
  view: PlanView;
  /** In annotate mode a press places a label instead of panning. */
  annotating: boolean;
  toggleZoomAt: (clientX: number, clientY: number) => void;
  /** A press on the plan (closes an open label). */
  onPress: () => void;
}

/**
 * Panning and pinching the plan with any pointer (mouse, pen and touch alike), a double
 * tap to zoom on touch and a double click on desktop.
 */
export function usePlanPointer({ containerRef, view, annotating, toggleZoomAt, onPress }: Options) {
  const { viewRef, clampView, setView, commitView } = view;
  const [isPanning, setIsPanning] = useState(false);
  const pointersRef = useRef(new Map<number, Point>());
  const gestureRef = useRef<{ start: View; mid: Point; dist: number; left: number; top: number } | null>(null);
  const lastTapRef = useRef(0);
  const lastPointerTypeRef = useRef('mouse');

  // Snapshot the view and pointers at the start of a pan/pinch (and again
  // whenever a finger is added or lifted, so nothing jumps).
  const beginGesture = useCallback(() => {
    const container = containerRef.current;
    const pts = Array.from(pointersRef.current.values());
    if (!container || pts.length === 0) {
      gestureRef.current = null;
      return;
    }
    const rect = container.getBoundingClientRect();
    const [a, b] = pts;
    gestureRef.current = { start: { ...viewRef.current }, mid: midpoint(a, b), dist: b ? distance(a, b) : 0, left: rect.left, top: rect.top };
  }, [containerRef, viewRef]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    lastPointerTypeRef.current = e.pointerType;
    if (annotating) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    onPress();
    containerRef.current?.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (e.pointerType === 'touch' && pointersRef.current.size === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        lastTapRef.current = 0;
        toggleZoomAt(e.clientX, e.clientY);
      } else {
        lastTapRef.current = now;
      }
    }

    beginGesture();
    setIsPanning(true);
  }, [annotating, beginGesture, toggleZoomAt, onPress, containerRef]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gestureRef.current;
    if (!g) return;
    const [a, b] = Array.from(pointersRef.current.values());
    const mid = b ? midpoint(a, b) : a;
    const targetScale = b && g.dist > 0 ? g.start.scale * (distance(a, b) / g.dist) : g.start.scale;
    const scale = clampView({ ...g.start, scale: targetScale }).scale;
    // The plan point under the gesture's start midpoint follows the fingers.
    const from = { x: g.mid.x - g.left, y: g.mid.y - g.top };
    const to = { x: mid.x - g.left, y: mid.y - g.top };
    setView({ scale, ...followPivot(g.start, from, to, scale / g.start.scale) });
  }, [clampView, setView]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (!pointersRef.current.delete(e.pointerId)) return;
    if (containerRef.current?.hasPointerCapture(e.pointerId)) {
      containerRef.current.releasePointerCapture(e.pointerId);
    }
    if (pointersRef.current.size > 0) {
      beginGesture();
    } else {
      gestureRef.current = null;
      setIsPanning(false);
      commitView(true);
    }
  }, [beginGesture, commitView, containerRef]);

  // Double-click zoom (desktop; touch double-tap is handled on pointerdown)
  const onDoubleClick = useCallback((e: React.MouseEvent) => {
    if (annotating || lastPointerTypeRef.current !== 'mouse') return;
    toggleZoomAt(e.clientX, e.clientY);
  }, [annotating, toggleZoomAt]);

  return { isPanning, onPointerDown, onPointerMove, onPointerUp, onDoubleClick };
}
