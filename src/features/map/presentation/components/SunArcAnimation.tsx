// SunArcAnimation Component
// Displays an animated sun/moon following natural astronomical path across the map
// Optimized for performance with memoization and GPU-accelerated animations

import React, { useMemo, useEffect, useState, memo } from 'react';
import {
  calculateLocalSolarTime,
  calculateSunriseSunset,
  celestialPosition,
  getSeasonDayOfYear,
  type Season,
  type SunriseSunsetInfo,
} from '../../domain/sunArc';
import { SunRays } from './sun-arc/SunRays';
import { MoonCraters } from './sun-arc/MoonCraters';

export type { Season, SunriseSunsetInfo } from '../../domain/sunArc';
export { calculateSunriseSunset, getSeasonDayOfYear } from '../../domain/sunArc';

interface SunArcAnimationProps {
  hour: number;
  enabled: boolean;
  isNightMode: boolean;
  longitude?: number;
  latitude?: number;
  useRealTime?: boolean;
  season?: Season;
  onDayNightChange?: (isDay: boolean, sunInfo: SunriseSunsetInfo) => void;
}

/**
 * SunArcAnimation Component
 *
 * Optimized for performance:
 * - Uses GPU-accelerated transforms via will-change
 * - Memoizes calculations and sub-components
 * - Minimal re-renders through careful state management
 */
const SunArcAnimation: React.FC<SunArcAnimationProps> = ({
  hour,
  enabled,
  longitude = 23,
  latitude = 40,
  useRealTime = true,
  season = 'current',
  onDayNightChange,
}) => {
  const [simulatedHour, setSimulatedHour] = useState<number>(() =>
    calculateLocalSolarTime(longitude)
  );

  // Get day of year based on season selection
  const dayOfYear = useMemo(() => getSeasonDayOfYear(season), [season]);

  // Animation effect - updates position periodically
  useEffect(() => {
    if (!enabled) return;

    setSimulatedHour(calculateLocalSolarTime(longitude));

    const interval = setInterval(() => {
      setSimulatedHour(prev => {
        const next = prev + 0.001;
        return next >= 24 ? next - 24 : next;
      });
    }, 6000);

    return () => clearInterval(interval);
  }, [longitude, enabled]);

  const effectiveHour = useRealTime ? simulatedHour : hour;

  // Calculate sunrise/sunset for current season
  const sunInfo = useMemo(() => {
    const { sunrise, sunset } = calculateSunriseSunset(latitude, dayOfYear);
    const isDay = effectiveHour >= sunrise && effectiveHour < sunset;
    return { sunrise, sunset, isDay, dayOfYear };
  }, [latitude, dayOfYear, effectiveHour]);

  // Notify parent of day/night changes
  useEffect(() => {
    if (onDayNightChange && enabled) {
      onDayNightChange(sunInfo.isDay, sunInfo);
    }
  }, [sunInfo.isDay, sunInfo, onDayNightChange, enabled]);

  // Calculate celestial body position - memoized
  const celestialBody = useMemo(
    () => celestialPosition(effectiveHour, latitude, dayOfYear, sunInfo),
    [effectiveHour, latitude, dayOfYear, sunInfo],
  );

  if (!enabled) return null;

  return (
    <>
      {/* Celestial body container */}
      <div
        className="absolute pointer-events-none z-[401]"
        style={{
          left: `${celestialBody.x}%`,
          top: `${celestialBody.y}%`,
          transform: `translate(-50%, -50%) scale(${celestialBody.scale})`,
          transition: 'left 1s ease-out, top 1s ease-out, transform 0.3s ease-out',
          willChange: 'left, top',
        }}
      >
        {celestialBody.isSun && celestialBody.colors ? (
          <div className="relative">
            {/* Rotating rays - smaller */}
            <SunRays colors={celestialBody.colors} isGoldenHour={celestialBody.isGoldenHour} />

            {/* Sun body - reduced glow */}
            <div
              className="relative rounded-full"
              style={{
                width: '36px',
                height: '36px',
                background: `radial-gradient(circle at 35% 35%, #FFFFFF 0%, ${celestialBody.colors.body} 40%, ${celestialBody.colors.body}cc 100%)`,
                boxShadow: `0 0 12px ${celestialBody.colors.glow}`,
              }}
            />
          </div>
        ) : (
          <div className="relative">
            {/* Moon body - reduced glow */}
            <div
              className="relative rounded-full"
              style={{
                width: '28px',
                height: '28px',
                background: 'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #F0F4FF 35%, #E2E8F0 65%, #CBD5E1 100%)',
                boxShadow: '0 0 8px rgba(200,220,255,0.4)',
              }}
            >
              <MoonCraters />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default memo(SunArcAnimation);
