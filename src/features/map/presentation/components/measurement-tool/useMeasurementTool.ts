import { useCallback, useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import { useAppContext } from '@/src/app/providers/AppContext';
import { measurementTotals, previewPath } from '../../../domain/measurementTotals';
import type { MeasurementPoint, SavedMeasurement } from './measurementToolTypes';
import { useMeasurementSave } from './useMeasurementSave';
import { useSavedMeasurementLoad } from './useSavedMeasurementLoad';
import { useMeasurementDrawing } from './useMeasurementDrawing';

interface UseMeasurementToolArgs {
  enabled: boolean;
  onSave?: (measurement: SavedMeasurement) => void;
  viewMeasurement?: SavedMeasurement | null;
}

/** The measuring tool's drawing, its numbers, the saved measurement on show, and the save dialog. */
export function useMeasurementTool({ enabled, onSave, viewMeasurement }: UseMeasurementToolArgs) {
  const map = useMap();
  const { state } = useAppContext();
  const isLoggedIn = !!state.currentUser;

  const [points, setPoints] = useState<MeasurementPoint[]>([]);
  const [isPolygonClosed, setIsPolygonClosed] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [viewMeasurementData, setViewMeasurementData] = useState<SavedMeasurement | null>(null);
  const [cursorPosition, setCursorPosition] = useState<MeasurementPoint | null>(null);
  const [isNearFirstPoint, setIsNearFirstPoint] = useState(false);

  // Calculate measurements
  const { totalDistance, perimeter, area, previewDistance } = measurementTotals(points, isPolygonClosed, cursorPosition);
  const save = useMeasurementSave({ points, isPolygonClosed, totalDistance, area, perimeter, isLoggedIn, onSave });
  const { setShowSaveDialog, setMeasurementName, setAddress, setNotes, setSaveError } = save;

  const showSaved = useCallback((measurement: SavedMeasurement) => {
    setPoints(measurement.points);
    setIsPolygonClosed(measurement.type === 'area');
    setIsViewMode(true);
    setViewMeasurementData(measurement);
  }, []);
  useSavedMeasurementLoad(enabled, map, viewMeasurement, showSaved);

  // Reset state when measurement tool is disabled
  useEffect(() => {
    if (!enabled) {
      setPoints([]);
      setIsPolygonClosed(false);
      setShowSaveDialog(false);
      setIsNearFirstPoint(false);
      setIsViewMode(false);
      setViewMeasurementData(null);
    }
  }, [enabled, setShowSaveDialog]);

  useMeasurementDrawing({
    enabled, map, points, setPoints, isPolygonClosed, setIsPolygonClosed, isViewMode, setCursorPosition, setIsNearFirstPoint,
  });

  // Handle closing polygon manually
  const handleClosePolygon = useCallback(() => {
    if (points.length >= 3) {
      setIsPolygonClosed(true);
      setIsNearFirstPoint(false);
    }
  }, [points.length]);

  // Handle undo
  const handleUndo = useCallback(() => {
    if (isPolygonClosed) {
      setIsPolygonClosed(false);
    } else {
      setPoints((prev) => prev.slice(0, -1));
    }
  }, [isPolygonClosed]);

  // Handle clear
  const handleClear = useCallback(() => {
    setPoints([]);
    setIsPolygonClosed(false);
    setShowSaveDialog(false);
    setMeasurementName('');
    setAddress('');
    setNotes('');
    setSaveError(null);
  }, [setShowSaveDialog, setMeasurementName, setAddress, setNotes, setSaveError]);

  // View mode: start a new measurement
  const handleStartNew = useCallback(() => {
    setIsViewMode(false);
    setViewMeasurementData(null);
    handleClear();
  }, [handleClear]);

  // Get all points including cursor for preview line
  const previewPoints = previewPath(points, isPolygonClosed, cursorPosition);

  return {
    isLoggedIn,
    points,
    previewPoints,
    cursorPosition,
    isPolygonClosed,
    isNearFirstPoint,
    isViewMode,
    viewMeasurementData,
    totalDistance,
    perimeter,
    area,
    previewDistance,
    handleClosePolygon,
    handleUndo,
    handleClear,
    handleStartNew,
    save,
  };
}
