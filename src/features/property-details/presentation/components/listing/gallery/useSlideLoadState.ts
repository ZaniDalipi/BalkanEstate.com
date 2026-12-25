import { useCallback, useState } from 'react';

/**
 * Per photo, whether it has loaded, failed, and its shape. Slides stay
 * mounted, so this is tracked per URL rather than for "the current image".
 */
export function useSlideLoadState() {
  const [loadedUrls, setLoadedUrls] = useState<Record<string, true>>({});
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});
  const [aspects, setAspects] = useState<Record<string, number>>({});

  const markLoaded = useCallback((url: string, img: HTMLImageElement) => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setAspects((prev) => (prev[url] === ratio ? prev : { ...prev, [url]: ratio }));
    }
    setLoadedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }, []);

  /**
   * A warmed photo can already be complete before React attaches `onLoad`,
   * which would leave it behind the blur-up overlay; checking on mount shows
   * it in the same frame. The URL rides on a data attribute so this callback
   * keeps one identity and React does not reattach every slide's ref.
   */
  const registerSlideImage = useCallback((img: HTMLImageElement | null) => {
    const url = img?.dataset.galleryUrl;
    if (url && img.complete && img.naturalWidth > 0) markLoaded(url, img);
  }, [markLoaded]);

  const markFailed = useCallback((url: string) => setFailedUrls((prev) => ({ ...prev, [url]: true })), []);

  return { loadedUrls, failedUrls, aspects, markLoaded, registerSlideImage, markFailed };
}

export type SlideLoadState = ReturnType<typeof useSlideLoadState>;
