import { useCallback, useState } from 'react';
import { measurementApiClient } from '../../../data/measurement/measurementApi';
import type { MeasurementPoint, SavedMeasurement } from './measurementToolTypes';

interface UseMeasurementSaveArgs {
  points: MeasurementPoint[];
  isPolygonClosed: boolean;
  totalDistance: number;
  area: number;
  perimeter: number;
  isLoggedIn: boolean;
  onSave?: (measurement: SavedMeasurement) => void;
}

/**
 * The save dialog's form and the save: to the profile when signed in, else to
 * this browser (localStorage 'savedMeasurements'). Unnamed measurements take
 * the address, else the date.
 */
export function useMeasurementSave({ points, isPolygonClosed, totalDistance, area, perimeter, isLoggedIn, onSave }: UseMeasurementSaveArgs) {
  const [measurementName, setMeasurementName] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Handle save
  const handleSave = useCallback(async () => {
    if (points.length < 2) return;

    const name = measurementName.trim() || address.trim() || `Measurement ${new Date().toLocaleDateString()}`;

    const measurement: SavedMeasurement = {
      id: `measurement-${Date.now()}`,
      name,
      points,
      type: isPolygonClosed ? 'area' : 'distance',
      distance: totalDistance,
      area: isPolygonClosed ? area : undefined,
      perimeter: isPolygonClosed ? perimeter : undefined,
      address: address || undefined,
      notes: notes || undefined,
      createdAt: new Date(),
    };

    // If logged in, save to backend
    if (isLoggedIn) {
      setIsSaving(true);
      setSaveError(null);
      try {
        await measurementApiClient.saveMeasurement({
          name,
          points,
          type: isPolygonClosed ? 'area' : 'distance',
          distance: totalDistance,
          area: isPolygonClosed ? area : undefined,
          perimeter: isPolygonClosed ? perimeter : undefined,
          address: address || undefined,
          notes: notes || undefined,
        });
        onSave?.(measurement);
        setShowSaveDialog(false);
        setMeasurementName('');
        setAddress('');
        setNotes('');
      } catch (error) {
        setSaveError((error as Error).message || 'Failed to save measurement');
      } finally {
        setIsSaving(false);
      }
    } else {
      // Save to localStorage for non-logged-in users
      onSave?.(measurement);
      setShowSaveDialog(false);
      const saved = JSON.parse(localStorage.getItem('savedMeasurements') || '[]');
      saved.push(measurement);
      localStorage.setItem('savedMeasurements', JSON.stringify(saved));
      setMeasurementName('');
      setAddress('');
      setNotes('');
    }
  }, [points, isPolygonClosed, totalDistance, area, perimeter, measurementName, address, notes, onSave, isLoggedIn]);

  return {
    measurementName, setMeasurementName,
    address, setAddress,
    notes, setNotes,
    showSaveDialog, setShowSaveDialog,
    isSaving,
    saveError, setSaveError,
    handleSave,
  };
}
