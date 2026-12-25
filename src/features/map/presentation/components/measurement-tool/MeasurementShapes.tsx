import React from 'react';
import { Polyline, Polygon } from 'react-leaflet';
import type { MeasurementPoint } from './measurementToolTypes';

interface MeasurementShapesProps {
  points: MeasurementPoint[];
  previewPoints: MeasurementPoint[];
  cursorPosition: MeasurementPoint | null;
  isPolygonClosed: boolean;
  isViewMode: boolean;
}

/**
 * Measurement lines/polygon - rendered on overlayPane for visibility: the
 * closed shape, or the line (dashed to the cursor) with a faint closing line.
 */
export const MeasurementShapes: React.FC<MeasurementShapesProps> = ({ points, previewPoints, cursorPosition, isPolygonClosed, isViewMode }) => {
  if (points.length <= 1) return null;
  return (
    isPolygonClosed ? (
      <Polygon
        positions={points.map((p) => [p.lat, p.lng] as [number, number])}
        pathOptions={{
          color: isViewMode ? '#10B981' : '#0252CD',
          weight: isViewMode ? 5 : 3,
          fillColor: isViewMode ? '#10B981' : '#0252CD',
          fillOpacity: isViewMode ? 0.4 : 0.2,
        }}
        pane="overlayPane"
      />
    ) : (
      <>
        {/* Main measurement line */}
        <Polyline
          positions={previewPoints.map((p) => [p.lat, p.lng] as [number, number])}
          pathOptions={{
            color: isViewMode ? '#10B981' : '#0252CD',
            weight: isViewMode ? 5 : 3,
            dashArray: cursorPosition && points.length > 0 ? '10, 5' : undefined,
          }}
          pane="overlayPane"
        />
        {/* Preview closing line (from last point to first) when 3+ points */}
        {points.length >= 3 && !isViewMode && (
          <Polyline
            positions={[
              [points[points.length - 1].lat, points[points.length - 1].lng],
              [points[0].lat, points[0].lng],
            ]}
            pathOptions={{
              color: '#10B981',
              weight: 2,
              dashArray: '5, 10',
              opacity: 0.6,
            }}
            pane="overlayPane"
          />
        )}
      </>
    )
  );
};
