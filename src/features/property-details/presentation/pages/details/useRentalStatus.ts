import { useCallback, useEffect, useState } from 'react';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { markPropertyAsAvailable, markPropertyAsRented } from '@/src/features/properties';
import { isBeforeToday, isRentalExpired } from '../../../domain/rentalStatus';

const announce = (name: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(name, detail === undefined ? undefined : { detail }));

/**
 * The owner's rented/available switch: the status shown, the two dialogs and the rented
 * form, and the requests. Each change shows at once (app state and a window event for
 * other lists), then is sent; a failed request puts the status back.
 */
export function useRentalStatus(property: Property) {
  const { dispatch, fetchProperties } = useAppContext();
  const [showRentedModal, setShowRentedModal] = useState(false);
  const [showAvailableConfirm, setShowAvailableConfirm] = useState(false);
  const [rentedUntilDate, setRentedUntilDate] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [rentalNotes, setRentalNotes] = useState('');
  const [localStatus, setLocalStatus] = useState(isRentalExpired(property) ? 'active' : property.status);

  // Follow outside updates (a refetch, a realtime change), treating a past end date as active.
  const { status, rentedUntil } = property;
  useEffect(() => {
    setLocalStatus(isRentalExpired({ status, rentedUntil }) ? 'active' : status);
  }, [status, rentedUntil]);

  // Then the plain status, which wins over the line above: an expired rental still shows
  // as rented (recorded open item, kept as it was).
  useEffect(() => {
    setLocalStatus(status);
  }, [status]);

  const resetForm = useCallback(() => {
    setRentedUntilDate('');
    setTenantName('');
    setRentalNotes('');
  }, []);

  const closeRentedModal = useCallback(() => {
    setShowRentedModal(false);
    resetForm();
  }, [resetForm]);

  const markAsRented = useCallback(async () => {
    if (rentedUntilDate && isBeforeToday(rentedUntilDate)) return;
    setShowRentedModal(false);
    setLocalStatus('rented');
    const rentedAt = Date.now();
    const until = rentedUntilDate ? new Date(rentedUntilDate).getTime() : undefined;
    dispatch({ type: 'MARK_PROPERTY_RENTED', payload: { id: property.id, rentedAt, rentedUntil: until } });
    announce('property-status-update', { id: property.id, status: 'rented', rentedAt, rentedUntil: until });
    const tenant = tenantName.trim();
    const notes = rentalNotes.trim();
    resetForm();
    try {
      await markPropertyAsRented(property.id, rentedUntilDate || undefined, tenant || undefined, notes || undefined);
      fetchProperties?.();
      announce('property-status-changed');
    } catch {
      setLocalStatus('active');
      dispatch({ type: 'MARK_PROPERTY_AVAILABLE', payload: property.id });
    }
  }, [property.id, rentedUntilDate, tenantName, rentalNotes, fetchProperties, dispatch, resetForm]);

  const markAsAvailable = useCallback(async () => {
    setShowAvailableConfirm(false);
    setLocalStatus('active');
    dispatch({ type: 'MARK_PROPERTY_AVAILABLE', payload: property.id });
    announce('property-status-update', { id: property.id, status: 'active', rentedAt: undefined, rentedUntil: undefined });
    try {
      await markPropertyAsAvailable(property.id);
      fetchProperties?.();
      announce('property-status-changed');
    } catch {
      setLocalStatus('rented');
      dispatch({ type: 'MARK_PROPERTY_RENTED', payload: { id: property.id } });
    }
  }, [property.id, fetchProperties, dispatch]);

  return {
    localStatus,
    showRentedModal, openRentedModal: () => setShowRentedModal(true), closeRentedModal,
    showAvailableConfirm, openAvailableConfirm: () => setShowAvailableConfirm(true), closeAvailableConfirm: () => setShowAvailableConfirm(false),
    form: { rentedUntilDate, setRentedUntilDate, tenantName, setTenantName, rentalNotes, setRentalNotes },
    markAsRented,
    markAsAvailable,
  };
}

export type RentalStatus = ReturnType<typeof useRentalStatus>;
