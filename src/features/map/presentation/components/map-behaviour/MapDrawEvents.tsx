import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { pointerLatLng } from './pointerLatLng';

/**
 * MapDrawEvents Component
 *
 * Handles rectangle drawing on the map for area selection.
 * - Enables drawing mode (crosshair cursor, disabled panning)
 * - Handles mouse/touch events for drawing
 * - Calls onDrawComplete with drawn bounds
 */
export const MapDrawEvents: React.FC<{
  isDrawing: boolean;
  onDrawComplete: (bounds: L.LatLngBounds | null) => void;
}> = ({ isDrawing, onDrawComplete }) => {
  const map = useMap();

  // Use refs for everything that changes or is part of the drag state
  const tempRectRef = useRef<L.Rectangle | null>(null);
  const startPosRef = useRef<L.LatLng | null>(null);
  const isDraggingRef = useRef(false);

  // Keep a ref to the latest props to avoid stale closures in event handlers
  const propsRef = useRef({ isDrawing, onDrawComplete });
  useEffect(() => {
    propsRef.current.isDrawing = isDrawing;
    propsRef.current.onDrawComplete = onDrawComplete;
  }, [isDrawing, onDrawComplete]);

  // Effect to manage map state (dragging, cursor) based on the isDrawing prop.
  useEffect(() => {
    const container = map.getContainer();
    if (propsRef.current.isDrawing) {
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      container.style.cursor = 'crosshair';
    } else {
      map.dragging.enable();
      map.scrollWheelZoom.enable();
      container.style.cursor = '';
      // If drawing is cancelled from outside while dragging, abort the drag.
      if (isDraggingRef.current) {
        // This triggers the 'up' logic to clean up listeners and state
        window.dispatchEvent(new Event('mouseup'));
      }
    }
  }, [isDrawing, map]);

  // This main effect runs only ONCE to attach the listeners.
  useEffect(() => {
    const mapContainer = map.getContainer();

    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!isDraggingRef.current || !startPosRef.current) return;

      const currentPos = pointerLatLng(map, mapContainer, e);

      if (!tempRectRef.current) {
        tempRectRef.current = L.rectangle(
          L.latLngBounds(startPosRef.current, currentPos),
          {
            color: '#0252CD',
            weight: 2,
            dashArray: '5, 5',
            fillOpacity: 0.1,
          }
        ).addTo(map);
      } else {
        tempRectRef.current.setBounds(L.latLngBounds(startPosRef.current, currentPos));
      }
    };

    const handleUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;

      // Cleanup window listeners immediately
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);

      if (tempRectRef.current) {
        const bounds = tempRectRef.current.getBounds();
        map.removeLayer(tempRectRef.current); // Cleanup temp rectangle
        tempRectRef.current = null;

        // A tap (no drag) is not an area: stay in drawing mode, the tip says how.
        if (!bounds.getSouthWest().equals(bounds.getNorthEast())) {
          propsRef.current.onDrawComplete(bounds);
        }
      }
    };

    const handleStart = (e: MouseEvent | TouchEvent) => {
      // Check the ref'd prop to see if we should start drawing
      if (
        !propsRef.current.isDrawing ||
        isDraggingRef.current ||
        ('button' in e && e.button !== 0)
      ) {
        return;
      }
      e.preventDefault();

      isDraggingRef.current = true;

      startPosRef.current = pointerLatLng(map, mapContainer, e);

      // Attach listeners to window for dragging outside the map
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
      window.addEventListener('touchmove', handleMove, { passive: false });
      window.addEventListener('touchend', handleUp);
    };

    // Attach the start listeners to the map container
    mapContainer.addEventListener('mousedown', handleStart);
    mapContainer.addEventListener('touchstart', handleStart, { passive: false });

    return () => {
      // Cleanup listeners when component unmounts
      mapContainer.removeEventListener('mousedown', handleStart);
      mapContainer.removeEventListener('touchstart', handleStart);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [map]); // This effect depends only on `map`, so it runs once.

  return null;
};
