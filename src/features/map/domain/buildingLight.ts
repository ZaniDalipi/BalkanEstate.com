/** How 3D buildings are lit through the day: the period of an hour and its wall and roof colours. */

// Time periods for dynamic theming
export type TimePeriod = 'night' | 'dawn' | 'morning' | 'noon' | 'afternoon' | 'sunset' | 'dusk';

/**
 * Get the time period based on hour
 */
export const getTimePeriod = (hour: number): TimePeriod => {
  if (hour >= 0 && hour < 5) return 'night';
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'sunset';
  if (hour >= 20 && hour < 22) return 'dusk';
  return 'night';
};

/**
 * Get building colors based on time of day
 * Creates realistic lighting effects that change throughout the day
 */
export const getBuildingColorsByTime = (hour: number): { wallColor: string; roofColor: string; shadows: boolean } => {
  const period = getTimePeriod(hour);

  switch (period) {
    case 'night':
      // Deep blue/navy night colors
      return {
        wallColor: 'rgba(30, 40, 65, 0.92)',
        roofColor: 'rgba(45, 55, 80, 0.88)',
        shadows: true,
      };
    case 'dawn':
      // Warm pink/orange dawn light
      return {
        wallColor: 'rgba(180, 140, 130, 0.9)',
        roofColor: 'rgba(200, 160, 140, 0.88)',
        shadows: true,
      };
    case 'morning':
      // Fresh morning light - slightly warm
      return {
        wallColor: 'rgba(200, 195, 180, 0.9)',
        roofColor: 'rgba(180, 175, 165, 0.88)',
        shadows: true,
      };
    case 'noon':
      // Bright midday - neutral/bright
      return {
        wallColor: 'rgba(220, 220, 215, 0.9)',
        roofColor: 'rgba(195, 195, 190, 0.88)',
        shadows: true,
      };
    case 'afternoon':
      // Warm afternoon golden hour approaching
      return {
        wallColor: 'rgba(210, 200, 180, 0.9)',
        roofColor: 'rgba(190, 180, 165, 0.88)',
        shadows: true,
      };
    case 'sunset':
      // Golden/orange sunset light
      return {
        wallColor: 'rgba(200, 150, 100, 0.9)',
        roofColor: 'rgba(220, 160, 90, 0.88)',
        shadows: true,
      };
    case 'dusk':
      // Purple/blue dusk transition
      return {
        wallColor: 'rgba(100, 90, 120, 0.9)',
        roofColor: 'rgba(120, 100, 130, 0.88)',
        shadows: true,
      };
    default:
      return {
        wallColor: 'rgba(200, 200, 200, 0.9)',
        roofColor: 'rgba(180, 180, 180, 0.88)',
        shadows: true,
      };
  }
};
