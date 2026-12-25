import { useCallback, useEffect, useRef, useState } from 'react';
import { USE_GOOGLE_MAPS } from './mapComponentProps';

/** Google Maps or Leaflet: the 30 s loading timeout, and the switch to Leaflet when Google fails. */
export function useGoogleMapsFallback() {
  // State to force fallback to Leaflet if Google Maps fails
  const [forceLeaflet, setForceLeaflet] = useState(false);
  // State to track loading timeout
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup loading timeout on unmount
  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, []);

  // Handle fallback to Leaflet
  const handleFallbackToLeaflet = useCallback(() => {
    setForceLeaflet(true);
  }, []);

  // Set a timeout to detect if loading takes too long (30 seconds)
  useEffect(() => {
    if (USE_GOOGLE_MAPS && !forceLeaflet) {
      // Check if Google Maps is already loaded
      if (window.google?.maps) {
        setLoadingTimedOut(false);
        return;
      }

      loadingTimeoutRef.current = setTimeout(() => {
        // Double-check if it loaded in the meantime
        if (!window.google?.maps) {
          setLoadingTimedOut(true);
        }
      }, 30000);
    }

    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [forceLeaflet]);

  return { forceLeaflet, loadingTimedOut, handleFallbackToLeaflet };
}
