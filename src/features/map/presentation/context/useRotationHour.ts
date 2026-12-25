import { useCallback, useEffect, useState } from 'react';

/** The hour promoted listings rotate by: checked every minute, and read again on refresh. */
export function useRotationHour() {
  const [currentRotationHour, setCurrentRotationHour] = useState(() => new Date().getHours());

  // Update rotation hour every minute (check for hour change)
  useEffect(() => {
    const interval = setInterval(() => {
      const newHour = new Date().getHours();
      if (newHour !== currentRotationHour) {
        setCurrentRotationHour(newHour);
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [currentRotationHour]);

  // Refresh rotation manually
  const refreshRotation = useCallback(() => {
    setCurrentRotationHour(new Date().getHours());
  }, []);

  return { currentRotationHour, refreshRotation };
}
