/**
 * The sun and moon drawn over the map: a simple seasonal model (declination,
 * sunrise and sunset, arc height), not the ephemeris in solarPosition.
 */

// Season types
export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'current';

// Map seasons to representative day of year
export const SEASON_DAY_OF_YEAR: Record<Exclude<Season, 'current'>, number> = {
  spring: 80,   // March 21 - Spring equinox
  summer: 172,  // June 21 - Summer solstice (longest day)
  autumn: 266,  // September 23 - Autumn equinox
  winter: 355,  // December 21 - Winter solstice (shortest day)
};

// Export sunrise/sunset info type
export interface SunriseSunsetInfo {
  sunrise: number;
  sunset: number;
  isDay: boolean;
  dayOfYear: number;
}

// Pre-calculated constants for performance
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const SOLAR_DECLINATION_FACTOR = 2 * Math.PI / 365;
const MS_PER_DAY = 86400000;

/**
 * Calculate the day of year (1-365/366)
 */
export const getDayOfYear = (date: Date): number => {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / MS_PER_DAY);
};

/**
 * Get day of year for a season
 */
export const getSeasonDayOfYear = (season: Season): number => {
  if (season === 'current') {
    return getDayOfYear(new Date());
  }
  return SEASON_DAY_OF_YEAR[season];
};

/**
 * Calculate solar declination angle in degrees
 */
export const getSolarDeclination = (dayOfYear: number): number => {
  return 23.45 * Math.sin(SOLAR_DECLINATION_FACTOR * (dayOfYear - 81));
};

/**
 * Calculate sunrise and sunset hours based on latitude and day of year
 * Exported for use in other components
 */
export const calculateSunriseSunset = (latitude: number, dayOfYear: number): { sunrise: number; sunset: number } => {
  const declination = getSolarDeclination(dayOfYear);
  const latRad = latitude * DEG_TO_RAD;
  const decRad = declination * DEG_TO_RAD;
  const cosHourAngle = -Math.tan(latRad) * Math.tan(decRad);

  // Handle polar day/night
  if (cosHourAngle < -1) return { sunrise: 0, sunset: 24 };
  if (cosHourAngle > 1) return { sunrise: 12, sunset: 12 };

  const daylightHours = (2 * Math.acos(cosHourAngle) * RAD_TO_DEG) / 15;
  return {
    sunrise: 12 - (daylightHours / 2),
    sunset: 12 + (daylightHours / 2)
  };
};

/**
 * Calculate the maximum sun altitude for the day
 */
export const getMaxSunAltitude = (latitude: number, dayOfYear: number): number => {
  return 90 - Math.abs(latitude - getSolarDeclination(dayOfYear));
};

/**
 * Calculate local solar time based on longitude
 */
export const calculateLocalSolarTime = (longitude: number, now: Date = new Date()): number => {
  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
  const localSolarTime = utcHours + (longitude / 15);

  // Normalize to 0-24 range
  return ((localSolarTime % 24) + 24) % 24;
};

// Simple color presets for sun at different altitudes
const SUN_COLORS = {
  veryLow: { body: '#FF5722', glow: 'rgba(255,87,34,0.6)', rays: 'rgba(255,100,50,0.8)' },
  low: { body: '#FF9800', glow: 'rgba(255,152,0,0.5)', rays: 'rgba(255,180,50,0.7)' },
  medium: { body: '#FFC107', glow: 'rgba(255,193,7,0.4)', rays: 'rgba(255,210,80,0.6)' },
  high: { body: '#FFEB3B', glow: 'rgba(255,235,59,0.35)', rays: 'rgba(255,245,120,0.5)' },
};

// Type for sun colors - flexible to accept any color preset
export type SunColorType = { body: string; glow: string; rays: string };

/**
 * Get sun color based on altitude - simple discrete buckets
 */
export const getSunColor = (altitude: number): SunColorType => {
  if (altitude < 5) return SUN_COLORS.veryLow;
  if (altitude < 15) return SUN_COLORS.low;
  if (altitude < 30) return SUN_COLORS.medium;
  return SUN_COLORS.high;
};

/** Where the sun or moon sits on the map (percent of its box), with the sun's colours and size. */
export type CelestialBody = {
  x: number;
  y: number;
  isSun: boolean;
  colors: SunColorType | null;
  scale: number;
  isGoldenHour: boolean;
};

/**
 * By day the sun runs east to west on an arc as high as the season allows,
 * larger and redder near the horizon; by night the moon takes a lower arc.
 */
export function celestialPosition(
  effectiveHour: number,
  latitude: number,
  dayOfYear: number,
  sunInfo: { sunrise: number; sunset: number; isDay: boolean },
): CelestialBody {
  const { sunrise, sunset, isDay } = sunInfo;
  const maxAltitude = getMaxSunAltitude(latitude, dayOfYear);
  const daylightHours = sunset - sunrise;

  if (isDay) {
    const dayProgress = (effectiveHour - sunrise) / daylightHours;
    const x = 100 - (dayProgress * 100);
    const arcHeight = (maxAltitude / 90) * 40;
    const altitudeProgress = Math.sin(dayProgress * Math.PI);
    const y = 50 - (altitudeProgress * arcHeight) + 10;
    const currentAltitude = altitudeProgress * maxAltitude;

    return {
      x,
      y,
      isSun: true,
      colors: getSunColor(currentAltitude),
      scale: currentAltitude < 15 ? 1.2 : 1.0,
      isGoldenHour: currentAltitude < 15,
    };
  }

  // Nighttime moon
  const nightHours = 24 - daylightHours;
  const nightProgress = effectiveHour >= sunset
    ? (effectiveHour - sunset) / nightHours
    : (effectiveHour + (24 - sunset)) / nightHours;

  return {
    x: 95 - (nightProgress * 90),
    y: 55 - (Math.sin(nightProgress * Math.PI) * 25),
    isSun: false,
    colors: null,
    scale: 0.9,
    isGoldenHour: false,
  };
}
