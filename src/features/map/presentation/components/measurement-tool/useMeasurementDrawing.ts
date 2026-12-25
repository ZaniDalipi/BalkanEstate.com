import { useCallback, useEffect } from 'react';
import type L from 'leaflet';
import { calculateDistance } from '../../../domain/measureMath';
import { closeThreshold } from '../../../domain/measurementTotals';
import type { MeasurementPoint } from './measurementToolTypes';

interface UseMeasurementDrawingArgs {
  enabled: boolean;
  map: L.Map;
  points: MeasurementPoint[];
  setPoints: React.Dispatch<React.SetStateAction<MeasurementPoint[]>>;
  isPolygonClosed: boolean;
  setIsPolygonClosed: (closed: boolean) => void;
  isViewMode: boolean;
  setCursorPosition: (point: MeasurementPoint | null) => void;
  setIsNearFirstPoint: (near: boolean) => void;
}

/**
 * Drawing on the map: a click adds a point, or closes the shape when it lands
 * on the first point (3+ points); the cursor is followed for the preview line;
 * the map shows a crosshair while the tool is on.
 */
export function useMeasurementDrawing({
  enabled, map, points, setPoints, isPolygonClosed, setIsPolygonClosed, isViewMode, setCursorPosition, setIsNearFirstPoint,
}: UseMeasurementDrawingArgs) {
  // Calculate close threshold based on zoom level (smaller at higher zoom)
  const getCloseThreshold = useCallback(() => closeThreshold(map.getZoom()), [map]);

  // Handle map clicks to add points
  useEffect(() => {
    if (!enabled) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      // Don't add points in view mode
      if (isPolygonClosed || isViewMode) return;

      const newPoint: MeasurementPoint = {
        lat: e.latlng.lat,
        lng: e.latlng.lng,
      };

      // Check if clicking near first point to close polygon (if we have 3+ points)
      if (points.length >= 3) {
        const firstPoint = points[0];
        const distance = calculateDistance(newPoint, firstPoint);
        const threshold = getCloseThreshold();
        if (distance < threshold) {
          // Close the polygon - don't add the point, just close
          setIsPolygonClosed(true);
          setIsNearFirstPoint(false);
          return;
        }
      }

      setPoints((prev) => [...prev, newPoint]);
    };

    const handleMouseMove = (e: L.LeafletMouseEvent) => {
      if (!isPolygonClosed) {
        const currentPos = { lat: e.latlng.lat, lng: e.latlng.lng };
        setCursorPosition(currentPos);

        // Check if near first point (for visual feedback)
        if (points.length >= 3) {
          const firstPoint = points[0];
          const distance = calculateDistance(currentPos, firstPoint);
          const threshold = getCloseThreshold();
          setIsNearFirstPoint(distance < threshold);
        }
      }
    };

    map.on('click', handleClick);
    map.on('mousemove', handleMouseMove);

    // Change cursor style
    map.getContainer().style.cursor = 'crosshair';

    return () => {
      map.off('click', handleClick);
      map.off('mousemove', handleMouseMove);
      map.getContainer().style.cursor = '';
    };
  }, [enabled, map, points, isPolygonClosed, isViewMode, getCloseThreshold, setPoints, setIsPolygonClosed, setCursorPosition, setIsNearFirstPoint]);
}
