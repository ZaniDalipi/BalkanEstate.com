import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { getTimePeriod } from '../Buildings3DLayer';
import { type Season, calculateSunriseSunset, getSeasonDayOfYear } from '../../../domain/sunArc';
import { calculateSunAzimuth, getCardinalDirection, getCardinalDirectionFull } from '../../../domain/sunCompass';

interface Options {
  onDateTimeChange: (dateTime: Date) => void;
  onSeasonChange?: (season: Season) => void;
  enabled: boolean;
  latitude: number;
}

/**
 * The chosen hour and season, the sun's bearing and the day's sunrise and
 * sunset; reports the hour (today at that hour) and the season up, and
 * plays the day forward one hour every 4 s.
 */
export function useSunControl({ onDateTimeChange, onSeasonChange, enabled, latitude }: Options) {
  const [hour, setHour] = useState(12); // 0-23
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<Season>('current');
  const animationRef = useRef<NodeJS.Timeout | null>(null);

  // Notify parent of season changes
  useEffect(() => {
    if (onSeasonChange) {
      onSeasonChange(selectedSeason);
    }
  }, [selectedSeason, onSeasonChange]);

  // Calculate sun position with season-aware day of year
  const dayOfYear = useMemo(() => getSeasonDayOfYear(selectedSeason), [selectedSeason]);
  const sunAzimuth = useMemo(() => calculateSunAzimuth(hour, latitude, dayOfYear), [hour, latitude, dayOfYear]);
  const cardinalDirection = useMemo(() => getCardinalDirection(sunAzimuth), [sunAzimuth]);
  const cardinalDirectionFull = useMemo(() => getCardinalDirectionFull(sunAzimuth), [sunAzimuth]);
  const timePeriod = useMemo(() => getTimePeriod(hour), [hour]);

  // Calculate sunrise/sunset for selected season
  const sunriseSunset = useMemo(() => {
    const dayOfYear = getSeasonDayOfYear(selectedSeason);
    return calculateSunriseSunset(latitude, dayOfYear);
  }, [selectedSeason, latitude]);

  // Check if current hour is daytime
  const isCurrentlyDay = useMemo(() => {
    return hour >= sunriseSunset.sunrise && hour < sunriseSunset.sunset;
  }, [hour, sunriseSunset]);

  // Create date with current date but specified hour
  const createDateTime = useCallback((h: number) => {
    const date = new Date();
    date.setHours(h, 0, 0, 0);
    return date;
  }, []);

  // Update parent when hour changes
  useEffect(() => {
    if (enabled) {
      onDateTimeChange(createDateTime(hour));
    }
  }, [hour, enabled, onDateTimeChange, createDateTime]);

  // Animation: cycle through hours
  useEffect(() => {
    if (isPlaying && enabled) {
      animationRef.current = setInterval(() => {
        setHour((prev) => (prev + 1) % 24);
      }, 4000); // Change hour every 400ms
    } else {
      if (animationRef.current) {
        clearInterval(animationRef.current);
        animationRef.current = null;
      }
    }

    return () => {
      if (animationRef.current) {
        clearInterval(animationRef.current);
      }
    };
  }, [isPlaying, enabled]);

  // Quick time presets
  const setTime = (h: number) => {
    setIsPlaying(false);
    setHour(h);
  };

  return {
    hour, setHour, isPlaying, setIsPlaying, isExpanded, setIsExpanded, selectedSeason, setSelectedSeason,
    sunAzimuth, cardinalDirection, cardinalDirectionFull, timePeriod, sunriseSunset, isCurrentlyDay, setTime,
  };
}

export type SunControlState = ReturnType<typeof useSunControl>;
