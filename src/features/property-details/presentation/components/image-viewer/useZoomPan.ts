import { useCallback, useEffect, useRef, useState } from 'react';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

/**
 * Zoom and pan of the photo. The refs mirror the state so gesture handlers read the
 * latest values without re-binding.
 */
export function useZoomPan(
  imageAreaRef: React.RefObject<HTMLDivElement | null>,
  imageElRef: React.RefObject<HTMLImageElement | null>,
) {
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const zoomRef = useRef(1);
  const panXRef = useRef(0);
  const panYRef = useRef(0);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { panXRef.current = panX; }, [panX]);
  useEffect(() => { panYRef.current = panY; }, [panY]);

  const resetZoom = useCallback(() => { setZoom(1); setPanX(0); setPanY(0); }, []);

  const zoomIn = useCallback(() => setZoom(z => Math.min(MAX_ZOOM, parseFloat((z + 0.5).toFixed(1)))), []);
  const zoomOut = useCallback(() => {
    setZoom(z => {
      const n = Math.max(MIN_ZOOM, parseFloat((z - 0.5).toFixed(1)));
      if (n === 1) { setPanX(0); setPanY(0); }
      return n;
    });
  }, []);

  // Clamp pan so the (scaled) image can travel all the way to its own edges —
  // no further, no less. Bounds are derived from the real container + image
  // sizes rather than a fixed constant, so panning works on any screen size.
  const clampPan = useCallback((x: number, y: number, z: number) => {
    const container = imageAreaRef.current;
    const img = imageElRef.current;
    if (!container || !img || !img.naturalWidth || !img.naturalHeight) {
      const max = (z - 1) * 160;
      return { x: Math.max(-max, Math.min(max, x)), y: Math.max(-max, Math.min(max, y)) };
    }
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    // Image is rendered with object-contain, so it fits inside the container first.
    const fit = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
    const renderedW = img.naturalWidth * fit;
    const renderedH = img.naturalHeight * fit;
    // Half of the amount the scaled image overflows the container on each axis.
    const maxX = Math.max(0, (renderedW * z - cw) / 2);
    const maxY = Math.max(0, (renderedH * z - ch) / 2);
    return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
  }, [imageAreaRef, imageElRef]);

  // Keep the pan within bounds whenever the zoom level changes (e.g. via the
  // +/- buttons or wheel), so zooming out re-centers instead of leaving gaps.
  useEffect(() => {
    if (zoom <= 1) return;
    const c = clampPan(panXRef.current, panYRef.current, zoom);
    if (c.x !== panXRef.current) setPanX(c.x);
    if (c.y !== panYRef.current) setPanY(c.y);
  }, [zoom, clampPan]);

  return { zoom, panX, panY, setZoom, setPanX, setPanY, zoomRef, panXRef, panYRef, resetZoom, zoomIn, zoomOut, clampPan };
}

export type ZoomPan = ReturnType<typeof useZoomPan>;
