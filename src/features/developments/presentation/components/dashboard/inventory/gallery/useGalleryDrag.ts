import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { movePhoto } from '../../../../../domain/residencePhotos';
import { movedPastThreshold, slotAtPoint, type SlotRect } from './dragOrder';

/** A photo being dragged: where it came from, the slot it is over, and where to draw it under the pointer. */
export interface GalleryDrag {
  from: number;
  over: number;
  url: string;
  /** The ghost's top-left corner and size, in viewport pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Press {
  index: number;
  pointerId: number;
  startX: number;
  startY: number;
  /** Pointer position inside the tile, so the ghost stays under the finger where it was grabbed. */
  grabX: number;
  grabY: number;
  rects: SlotRect[] | null;
}

/**
 * Drag photos into a new order. A mouse drags a whole tile; touch and pen
 * drag by the tile's handle (`[data-drag-handle]`), so swiping the list still
 * scrolls. The order shown follows the pointer (`order`); `onDrop` gets the
 * new order (and where the photo came from) on release. Esc or a cancelled pointer puts everything back.
 */
export function useGalleryDrag(urls: string[], onDrop: (next: string[], from: number) => void, enabled: boolean) {
  const listRef = useRef<HTMLUListElement>(null);
  const press = useRef<Press | null>(null);
  const [drag, setDrag] = useState<GalleryDrag | null>(null);
  const latest = useRef({ urls, onDrop, drag });
  latest.current = { urls, onDrop, drag };
  // A drag ends in a click on the tile it was released over: swallow that one.
  const justDragged = useRef(false);

  const end = useCallback((commit: boolean) => {
    const { drag: d, urls: current, onDrop: drop } = latest.current;
    press.current = null;
    setDrag(null);
    if (commit && d && d.over !== d.from) drop(movePhoto(current, d.from, d.over), d.from);
  }, []);

  const onPointerDown = useCallback(
    (index: number) => (e: React.PointerEvent<HTMLElement>) => {
      if (!enabled || e.button !== 0) return;
      const target = e.target as HTMLElement;
      const onHandle = !!target.closest('[data-drag-handle]');
      if (!onHandle && (e.pointerType !== 'mouse' || target.closest('button'))) return;
      const tile = e.currentTarget.getBoundingClientRect();
      press.current = { index, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, grabX: e.clientX - tile.left, grabY: e.clientY - tile.top, rects: null };
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) return undefined;
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pointerId) return;
      if (!p.rects) {
        if (!movedPastThreshold(e.clientX - p.startX, e.clientY - p.startY)) return;
        const tiles = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-drag-slot]') ?? []);
        p.rects = tiles.map((t) => t.getBoundingClientRect());
      }
      e.preventDefault();
      const r = p.rects[p.index];
      if (!r) return;
      setDrag({
        from: p.index,
        over: Math.max(0, slotAtPoint(p.rects, e.clientX, e.clientY)),
        url: latest.current.urls[p.index],
        x: e.clientX - p.grabX,
        y: e.clientY - p.grabY,
        width: r.width,
        height: r.height,
      });
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pointerId) return;
      justDragged.current = !!latest.current.drag;
      end(true);
    };
    const cancel = (e: PointerEvent) => {
      if (press.current && e.pointerId === press.current.pointerId) end(false);
    };
    // Esc drops the photo back where it was, before the dialog around it sees the key.
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !latest.current.drag) return;
      e.preventDefault();
      e.stopPropagation();
      end(false);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
    };
  }, [enabled, end]);

  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (!justDragged.current) return;
    justDragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const order = drag ? movePhoto(urls, drag.from, drag.over) : urls;
  return { listRef, drag, order, onPointerDown, onClickCapture };
}
