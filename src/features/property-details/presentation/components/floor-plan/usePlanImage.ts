import { useCallback, useState } from 'react';

/** The plan image: loading, failed, and its natural size once loaded. */
export function usePlanImage() {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

  const onLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    setIsLoading(false);
    setHasError(false);
  }, []);

  const onError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  /** Another plan (or a retry): back to loading. */
  const reload = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
  }, []);

  return { isLoading, hasError, imageDimensions, onLoad, onError, reload };
}
