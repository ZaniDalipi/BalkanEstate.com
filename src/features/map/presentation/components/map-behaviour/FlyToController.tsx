import React, { useEffect } from 'react';
import { useMap } from 'react-leaflet';

/**
 * FlyToController Component
 *
 * Handles flying the map to a specific location with smooth animation.
 * Calls onComplete callback when animation finishes.
 */
export const FlyToController: React.FC<{
  target: { center: [number, number]; zoom: number } | null;
  onComplete: () => void;
}> = ({ target, onComplete }) => {
  const map = useMap();

  useEffect(() => {
    if (target) {
      const onMoveEnd = () => {
        onComplete();
        map.off('moveend', onMoveEnd);
      };
      map.on('moveend', onMoveEnd);
      map.flyTo(target.center, target.zoom, {
        animate: true,
        duration: 2.5,
      });
    }
  }, [target, map, onComplete]);

  return null;
};
