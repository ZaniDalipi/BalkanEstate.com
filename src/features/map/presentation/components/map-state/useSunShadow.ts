import { useCallback, useEffect, useState } from 'react';
import { type Season } from '../../../domain/sunArc';

/** The sun and shadow controls' time and season: manual once moved, real time again when 3D buildings go off. */
export function useSunShadow(show3DBuildings: boolean) {
  const [shadowDateTime, setShadowDateTime] = useState<Date>(new Date());
  const [isManualTimeControl, setIsManualTimeControl] = useState(false); // Track if user is controlling time
  const [selectedSeason, setSelectedSeason] = useState<Season>('current'); // Season for sun position

  // Handle shadow time change from SunPositionControl
  const handleShadowTimeChange = useCallback((dateTime: Date) => {
    setShadowDateTime(dateTime);
    setIsManualTimeControl(true); // User is now manually controlling time
  }, []);

  // Handle season change from SunPositionControl
  const handleSeasonChange = useCallback((season: Season) => {
    setSelectedSeason(season);
  }, []);

  // Reset to real time when 3D buildings is toggled off
  useEffect(() => {
    if (!show3DBuildings) {
      setIsManualTimeControl(false);
    }
  }, [show3DBuildings]);

  return { shadowDateTime, isManualTimeControl, selectedSeason, handleShadowTimeChange, handleSeasonChange };
}
