/**
 * useRainViewer - Hook to fetch real-time precipitation radar tile paths
 *
 * Uses the RainViewer API (free, no API key required) to get the latest
 * global precipitation radar data. Tiles auto-refresh every 10 minutes.
 *
 * @see https://www.rainviewer.com/api.html
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchLatestRadarFramePath } from '../../data/weatherApi';

const REFRESH_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Build a RainViewer XYZ tile URL from a frame path.
 * Color scheme 2 = universal, smooth=1 for anti-aliasing, snow=1 for snow overlay.
 */
export function buildRainViewerTileUrl(framePath: string): string {
  return `https://tilecache.rainviewer.com${framePath}/256/{z}/{x}/{y}/2/1_1.png`;
}

export function useRainViewer(enabled: boolean) {
  const [framePath, setFramePath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchLatestFrame = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setFramePath(await fetchLatestRadarFramePath());
    } catch (err) {
      setError((err as Error).message || 'Failed to load precipitation data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      // Clean up when disabled
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    fetchLatestFrame();
    intervalRef.current = setInterval(fetchLatestFrame, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, fetchLatestFrame]);

  const tileUrl = framePath ? buildRainViewerTileUrl(framePath) : null;

  return { tileUrl, framePath, isLoading, error };
}
