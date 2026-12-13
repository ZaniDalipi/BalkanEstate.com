/** The weather overlay's sample grid over the visible map (Open-Meteo). */

export interface WeatherGridPoint {
  lat: number;
  lng: number;
  temperature?: number;   // °C
  windSpeed?: number;     // km/h
  windDirection?: number; // degrees (0=N, 90=E, 180=S, 270=W)
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export type WeatherDataType = 'temperature' | 'wind';

export const GRID_SIZE = 8; // 8x8 = 64 points per request

/** Bounds rounded to 1 decimal, for a stable cache key. */
export function roundBounds(b: MapBounds): string {
  return `${b.north.toFixed(1)},${b.south.toFixed(1)},${b.east.toFixed(1)},${b.west.toFixed(1)}`;
}

/** GRID_SIZE × GRID_SIZE points spread evenly inside the bounds (row-major). */
export function generateGrid(bounds: MapBounds): { lats: number[]; lngs: number[] } {
  const latStep = (bounds.north - bounds.south) / (GRID_SIZE + 1);
  const lngStep = (bounds.east - bounds.west) / (GRID_SIZE + 1);
  const lats: number[] = [];
  const lngs: number[] = [];

  for (let i = 1; i <= GRID_SIZE; i++) {
    for (let j = 1; j <= GRID_SIZE; j++) {
      lats.push(+(bounds.south + i * latStep).toFixed(4));
      lngs.push(+(bounds.west + j * lngStep).toFixed(4));
    }
  }

  return { lats, lngs };
}

/** One location of an Open-Meteo answer (only the fields we read). */
export interface OpenMeteoLocation {
  current?: {
    temperature_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
}

/**
 * The grid points of an Open-Meteo answer: an array when several locations
 * were asked for, one object otherwise. Locations without `current` are skipped.
 */
export function weatherPointsFrom(json: OpenMeteoLocation | OpenMeteoLocation[], lats: number[], lngs: number[]): WeatherGridPoint[] {
  const items = Array.isArray(json) ? json : [json];
  const results: WeatherGridPoint[] = [];
  items.forEach((item, idx) => {
    if (item.current) {
      results.push({
        lat: lats[idx],
        lng: lngs[idx],
        temperature: item.current.temperature_2m,
        windSpeed: item.current.wind_speed_10m,
        windDirection: item.current.wind_direction_10m,
      });
    }
  });
  return results;
}
