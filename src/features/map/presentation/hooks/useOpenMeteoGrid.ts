/**
 * useOpenMeteoGrid - Fetch weather grid data from Open-Meteo API
 *
 * Completely free, no API key required. Fetches temperature and/or wind
 * data for a grid of points within the given map bounds.
 *
 * @see https://open-meteo.com/en/docs
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  generateGrid, roundBounds, type MapBounds, type WeatherDataType as DataType, type WeatherGridPoint,
} from '../../domain/weatherGrid';
import { fetchWeatherGrid } from '../../data/weatherApi';

export type { MapBounds, WeatherGridPoint };

const DEBOUNCE_MS = 1200;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 min cache

export function useOpenMeteoGrid(bounds: MapBounds | null, dataType: DataType | null) {
  const [data, setData] = useState<WeatherGridPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cacheRef = useRef<Map<string, { data: WeatherGridPoint[]; time: number }>>(new Map());
  const abortRef = useRef<AbortController>(undefined);

  const fetchGrid = useCallback(async (b: MapBounds, type: DataType) => {
    const key = `${roundBounds(b)}_${type}`;
    const cached = cacheRef.current.get(key);
    if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
      setData(cached.data);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setIsLoading(true);
      setError(null);

      const { lats, lngs } = generateGrid(b);
      const results = await fetchWeatherGrid(lats, lngs, type, controller.signal);

      cacheRef.current.set(key, { data: results, time: Date.now() });
      setData(results);
    } catch (err) {
      const e = err as Error;
      if (e.name !== 'AbortError') {
        setError(e.message || 'Failed to fetch weather data');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!bounds || !dataType) {
      setData([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchGrid(bounds, dataType), DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [bounds, dataType, fetchGrid]);

  return { data, isLoading, error };
}
