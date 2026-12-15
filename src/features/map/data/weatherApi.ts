/**
 * Weather overlays: Open-Meteo (temperature and wind) and RainViewer
 * (precipitation radar). Both are free third-party services with no key, not
 * our API, so the requests use plain fetch.
 */
import { weatherPointsFrom, type OpenMeteoLocation, type WeatherDataType, type WeatherGridPoint } from '../domain/weatherGrid';

const RAINVIEWER_API = 'https://api.rainviewer.com/public/weather-maps.json';

interface RainViewerFrame {
  time: number;
  path: string;
}

interface RainViewerResponse {
  version: string;
  generated: number;
  host: string;
  radar: {
    past: RainViewerFrame[];
    nowcast: RainViewerFrame[];
  };
}

/** The path of the latest radar frame. Throws when RainViewer has none. */
export async function fetchLatestRadarFramePath(): Promise<string> {
  // eslint-disable-next-line no-restricted-syntax -- third-party (RainViewer), not our API
  const res = await fetch(RAINVIEWER_API);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: RainViewerResponse = await res.json();

  const past = data.radar?.past;
  if (past && past.length > 0) {
    // Use the most recent actual radar frame
    return past[past.length - 1].path;
  }
  throw new Error('No radar frames available');
}

/** Current temperature or wind at each grid point. */
export async function fetchWeatherGrid(
  lats: number[],
  lngs: number[],
  type: WeatherDataType,
  signal: AbortSignal,
): Promise<WeatherGridPoint[]> {
  const currentParams =
    type === 'temperature'
      ? 'current=temperature_2m'
      : 'current=wind_speed_10m,wind_direction_10m';

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lngs.join(',')}&${currentParams}&timezone=auto`;

  // eslint-disable-next-line no-restricted-syntax -- third-party (Open-Meteo), not our API
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Open-Meteo API error: ${res.status}`);
  const json = (await res.json()) as OpenMeteoLocation | OpenMeteoLocation[];
  return weatherPointsFrom(json, lats, lngs);
}
