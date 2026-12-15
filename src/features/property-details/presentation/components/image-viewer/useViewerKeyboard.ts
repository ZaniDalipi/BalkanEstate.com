import { useEffect } from 'react';

interface Options {
  annotateMode: boolean;
  isZoomed: () => boolean;
  exitAnnotate: () => void;
  goNext: () => void;
  goPrev: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  undo: () => void;
  onClose: () => void;
}

/**
 * The viewer's keys: arrows move between photos, +/-/0 zoom, Ctrl+Z undoes a stroke,
 * Escape steps back (annotate, then zoom, then close). Also locks the page scroll.
 */
export function useViewerKeyboard({ annotateMode, isZoomed, exitAnnotate, goNext, goPrev, zoomIn, zoomOut, resetZoom, undo, onClose }: Options) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && !annotateMode) goNext();
      else if (e.key === 'ArrowLeft' && !annotateMode) goPrev();
      else if (e.key === 'Escape') { if (annotateMode) exitAnnotate(); else if (isZoomed()) resetZoom(); else onClose(); }
      else if ((e.key === '+' || e.key === '=') && !annotateMode) zoomIn();
      else if (e.key === '-' && !annotateMode) zoomOut();
      else if (e.key === '0' && !annotateMode) resetZoom();
      else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && annotateMode) { e.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, onClose, resetZoom, zoomIn, zoomOut, annotateMode, undo, exitAnnotate, isZoomed]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
}
