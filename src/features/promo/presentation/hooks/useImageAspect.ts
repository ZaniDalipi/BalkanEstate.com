import { useCallback, useState } from 'react';

/**
 * The natural aspect ratio of a loaded image, so a slot can take the
 * creative's shape. Use `read` both as the ref and in onLoad: a creative
 * already in cache is complete before React attaches the handler, so onLoad
 * never fires and the slot would keep its default shape.
 */
export function useImageAspect() {
  const [aspect, setAspect] = useState<number | null>(null);
  const read = useCallback((el: HTMLImageElement | null) => {
    if (!el || !el.complete) return;
    const { naturalWidth: nw, naturalHeight: nh } = el;
    if (nw > 0 && nh > 0) setAspect(nw / nh);
  }, []);
  return { aspect, read };
}
