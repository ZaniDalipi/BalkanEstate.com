/** The sun control's pure rules: times as text, the sun's compass bearing and the colours of each part of the day. */

// Helper to format decimal hours to time string
export const formatDecimalHour = (decimalHour: number): string => {
  const hours = Math.floor(decimalHour);
  const minutes = Math.round((decimalHour - hours) * 60);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, '0')} ${period}`;
};

/** A whole hour as 12-hour text: 0 → "12:00 AM". */
export const formatWholeHour = (h: number) => {
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:00 ${period}`;
};

// Calculate sun azimuth and altitude based on time, latitude, and day of year
// Uses standard astronomical solar position formulas
export const calculateSunAzimuth = (hour: number, latitude: number = 42, dayOfYear?: number): number => {
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;

  const doy = dayOfYear ?? (() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / 86400000);
  })();

  // Solar declination
  const declination = 23.45 * Math.sin((2 * Math.PI / 365) * (doy - 81));
  const hourAngle = (hour - 12) * 15;

  const latRad = latitude * DEG_TO_RAD;
  const decRad = declination * DEG_TO_RAD;
  const haRad = hourAngle * DEG_TO_RAD;

  // Solar altitude
  const sinAlt = Math.sin(latRad) * Math.sin(decRad) +
                 Math.cos(latRad) * Math.cos(decRad) * Math.cos(haRad);
  const altitude = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  // Solar azimuth
  const cosAltitude = Math.cos(altitude);
  if (cosAltitude === 0) return 180;

  const cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) /
                (Math.cos(latRad) * cosAltitude);
  let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAz))) * RAD_TO_DEG;

  // Afternoon: sun is west (azimuth > 180)
  if (hourAngle > 0) {
    azimuth = 360 - azimuth;
  }

  return azimuth;
};

// Get cardinal direction name from azimuth (short form - used as keys for translation)
export const getCardinalDirection = (azimuth: number): string => {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(azimuth / 45) % 8;
  return directions[index];
};

// Get full cardinal direction name (used as keys for translation)
export const getCardinalDirectionFull = (azimuth: number): string => {
  const directions = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
  const index = Math.round(azimuth / 45) % 8;
  return directions[index];
};

/** The gradient behind the time badge for each part of the day. */
export const timePeriodGradient = (timePeriod: string) => {
  switch (timePeriod) {
    case 'dawn': return 'from-orange-400 to-pink-400';
    case 'morning': return 'from-yellow-300 to-blue-300';
    case 'noon': return 'from-yellow-300 to-sky-400';
    case 'afternoon': return 'from-amber-300 to-orange-300';
    case 'sunset': return 'from-orange-500 to-purple-500';
    case 'dusk': return 'from-purple-500 to-indigo-700';
    case 'night': return 'from-indigo-900 to-slate-900';
    default: return 'from-blue-400 to-cyan-400';
  }
};
