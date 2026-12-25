import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { measurementApiClient as api, type MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';

/**
 * The signed-in user's saved measurements: the list with the plan's limit,
 * the selected one, renaming (name, address) and deleting after a
 * confirmation. Each change refetches the list; a failure shows its message.
 */
export function useMyMeasurements() {
  const { t } = useTranslation(['common', 'account']);

  const [measurements, setMeasurements] = useState<SavedMeasurement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [maxAllowed, setMaxAllowed] = useState(5);
  const [isPro, setIsPro] = useState(false);
  const [selectedMeasurement, setSelectedMeasurement] = useState<string | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch measurements (the error text in the current language, without refetching on a language change)
  const tRef = useLatestRef(t);
  const fetchMeasurements = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await api.getMeasurements();
      setMeasurements(response.measurements || []);
      setMaxAllowed(response.maxAllowed);
      setIsPro(response.isPro);
    } catch (err) {
      setError((err as Error).message || tRef.current('common:measurements.errors.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [tRef]);

  useEffect(() => {
    fetchMeasurements();
  }, [fetchMeasurements]);

  // Handle edit
  const handleEdit = (measurement: SavedMeasurement) => {
    setEditingId(measurement.id);
    setEditName(measurement.name || '');
    setEditAddress(measurement.address || '');
    setEditNotes(measurement.notes || '');
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await api.updateMeasurement(id, {
        name: editName,
        address: editAddress,
        notes: editNotes,
      });
      setEditingId(null);
      fetchMeasurements();
    } catch (err) {
      setError((err as Error).message || t('common:measurements.errors.updateFailed'));
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditAddress('');
    setEditNotes('');
  };

  // Handle delete
  const handleDelete = async (id: string) => {
    if (isDeleting) return; // Prevent double-click
    setIsDeleting(true);
    try {
      await api.deleteMeasurement(id);
      setDeletingId(null);
      if (selectedMeasurement === id) setSelectedMeasurement(null);
      fetchMeasurements();
    } catch (err) {
      setError((err as Error).message || t('common:measurements.errors.deleteFailed'));
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    measurements, isLoading, error, maxAllowed, isPro, selectedMeasurement, setSelectedMeasurement,
    editingId, editName, setEditName, editAddress, setEditAddress, handleEdit, handleSaveEdit, handleCancelEdit,
    deletingId, setDeletingId, isDeleting, handleDelete,
  };
}

export type MyMeasurementsState = ReturnType<typeof useMyMeasurements>;
