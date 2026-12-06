import { useEffect } from 'react';

interface Options {
  hasPhotos: boolean;
  showPhoto: (index: number) => void;
  activePhoto: number;
  detail: string | null;
  closeDetail: () => void;
  editing: string | null;
  submitLabel: (id: string) => void;
  annotating: boolean;
  exitAnnotate: () => void;
  zoom: (direction: 'in' | 'out') => void;
  resetTransform: () => void;
  onClose: () => void;
}

/**
 * The viewer's keys (not while typing, except Escape): arrows step through photos,
 * +/-/0 zoom, Escape steps back (details, naming, annotate mode, then close). Also
 * locks the page scroll while open.
 */
export function useFloorPlanKeyboard(o: Options) {
  const { hasPhotos, showPhoto, activePhoto, detail, closeDetail, editing, submitLabel, annotating, exitAnnotate, zoom, resetTransform, onClose } = o;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target?.closest?.('input, textarea, select');
      if (typing && e.key !== 'Escape') return;
      switch (e.key) {
        case 'ArrowRight':
          if (hasPhotos) { e.preventDefault(); showPhoto(activePhoto + 1); }
          break;
        case 'ArrowLeft':
          if (hasPhotos) { e.preventDefault(); showPhoto(activePhoto - 1); }
          break;
        case 'Escape':
          if (detail) closeDetail();
          else if (editing) submitLabel(editing);
          else if (annotating) exitAnnotate();
          else onClose();
          break;
        case '+':
        case '=':
          zoom('in');
          break;
        case '-':
          zoom('out');
          break;
        case '0':
          resetTransform();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, zoom, resetTransform, annotating, exitAnnotate, editing, detail, closeDetail, submitLabel, hasPhotos, showPhoto, activePhoto]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
}
