import { useRef, useState } from 'react';
import type React from 'react';

/**
 * Dropping a file onto an area: whether a file is being dragged over it, and the
 * drag handlers (none when dropping is not allowed). The counter keeps the area
 * highlighted while the pointer crosses its children.
 */
export const useFileDrop = (onFile: (file: File) => void | Promise<void>, enabled: boolean) => {
  const [active, setActive] = useState(false);
  const depth = useRef(0);
  const stop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handlers = {
    onDragEnter: (e: React.DragEvent) => {
      stop(e);
      depth.current++;
      if (e.dataTransfer.types.includes('Files')) setActive(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      stop(e);
      depth.current--;
      if (depth.current === 0) setActive(false);
    },
    onDragOver: stop,
    onDrop: async (e: React.DragEvent) => {
      stop(e);
      setActive(false);
      depth.current = 0;
      const file = e.dataTransfer.files?.[0];
      if (file) await onFile(file);
    },
  };

  return { active: enabled && active, handlers: enabled ? handlers : {} };
};
