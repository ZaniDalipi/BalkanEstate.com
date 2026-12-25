import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cacheBustedUrl, fitPhoto, toPhotoPoint, type EditorPath, type EditorPoint } from '../../../../domain/photoEditor';

/**
 * The editor's canvas: loads the photo (CORS-enabled, so the drawing can be
 * exported), fits it in the frame when it loads and on resize, and keeps the
 * strokes drawn on it in photo coordinates, so they stay put when it is
 * refitted. Returns the pointer handlers for mouse and touch, and undo.
 */
export function usePhotoEditorCanvas(imageUrl: string) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(new Image());
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDrawing, setIsDrawing] = useState(false);
  const [paths, setPaths] = useState<EditorPath[]>([]);
  const [currentPath, setCurrentPath] = useState<EditorPath | null>(null);
  const [color, setColor] = useState('#FF0000');
  const [lineWidth, setLineWidth] = useState(5);
  const [imageLoaded, setImageLoaded] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const img = imageRef.current;
    if (!canvas || !ctx || !img.src || !imageLoaded) return;

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);
    ctx.drawImage(img, 0, 0);
    [...paths, currentPath].forEach(path => {
      if (!path) return;
      ctx.beginPath();
      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      path.points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
    });
    ctx.restore();
  }, [zoom, offset, paths, currentPath, imageLoaded]);

  const fitImageToCanvas = useCallback(() => {
    const container = containerRef.current;
    const img = imageRef.current;
    if (!canvasRef.current || !container || !img.width || !img.height) return;
    const fit = fitPhoto({ width: container.clientWidth, height: container.clientHeight }, img);
    setZoom(fit.zoom);
    setOffset(fit.offset);
  }, []);

  useEffect(() => {
    const img = imageRef.current;
    // crossOrigin before src, so the photo is fetched with CORS.
    img.crossOrigin = 'anonymous';
    img.src = cacheBustedUrl(imageUrl, Date.now());
    img.onload = () => {
      setImageLoaded(true);
      // A moment later, so the frame has been measured.
      setTimeout(fitImageToCanvas, 50);
    };
    img.onerror = () => {
      // Without the cache buster, in case CORS still fails with it.
      img.crossOrigin = 'anonymous';
      img.src = imageUrl;
    };
  }, [imageUrl, fitImageToCanvas]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const handleResize = () => {
      if (imageLoaded) fitImageToCanvas();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [imageLoaded, fitImageToCanvas]);

  const pointAt = (clientX: number, clientY: number): EditorPoint | null => {
    const canvas = canvasRef.current;
    return canvas ? toPhotoPoint({ x: clientX, y: clientY }, canvas.getBoundingClientRect(), offset, zoom) : null;
  };
  const start = (clientX: number, clientY: number) => {
    const point = pointAt(clientX, clientY);
    if (!point) return;
    setIsDrawing(true);
    setCurrentPath({ points: [point], color, lineWidth });
  };
  const extend = (clientX: number, clientY: number) => {
    if (!isDrawing || !currentPath) return;
    const point = pointAt(clientX, clientY);
    if (point) setCurrentPath(prev => (prev ? { ...prev, points: [...prev.points, point] } : null));
  };
  const end = () => {
    if (currentPath) {
      setPaths(prev => [...prev, currentPath]);
      setCurrentPath(null);
    }
    setIsDrawing(false);
  };

  const pointerHandlers = {
    onMouseDown: (e: React.MouseEvent) => start(e.clientX, e.clientY),
    onMouseMove: (e: React.MouseEvent) => extend(e.clientX, e.clientY),
    onMouseUp: end,
    onMouseLeave: end,
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      start(e.touches[0].clientX, e.touches[0].clientY);
    },
    onTouchMove: (e: React.TouchEvent) => {
      e.preventDefault();
      if (!isDrawing || !currentPath) return;
      extend(e.touches[0].clientX, e.touches[0].clientY);
    },
    onTouchEnd: end,
  };

  return {
    canvasRef, containerRef, imageLoaded, pointerHandlers,
    color, setColor, lineWidth, setLineWidth,
    canUndo: paths.length > 0,
    undo: () => setPaths(prev => prev.slice(0, -1)),
  };
}
