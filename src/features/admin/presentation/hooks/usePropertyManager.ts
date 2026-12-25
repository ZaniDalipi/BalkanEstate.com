import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { getAdminPropertyPage, updateAdminProperty, deleteAdminProperty } from '../../data/propertyAdminApi';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';
import type { Property, PropertyEditForm } from '../../domain/adminProperty';
import {
  emptyPropertyEditForm, formatAdminDateTime, formatAdminPrice, pinState, propertyEditFormFrom, propertyListStats,
  propertyPageParams, propertyStatusBadge, propertyTypeLabel, propertyUpdateBody, withPromotion,
} from '../../domain/adminPropertyList';
import { useFlashMessages } from './useFlashMessages';
export type { PropertyImage, Property, PropertyEditForm } from '../../domain/adminProperty';

/**
 * The admin property table: one page of listings for the filters (loaded in
 * an effect), the view and edit windows, and save, promote and delete, which
 * update the loaded rows in place rather than reloading.
 */
export function usePropertyManager() {
  const { t } = useTranslation(['admin']);
  const { confirm } = useConfirmation();
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { error, setError, successMessage, flashError, flashSuccess } = useFlashMessages();

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterPromoted, setFilterPromoted] = useState<string>('all');

  // Edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editForm, setEditForm] = useState<PropertyEditForm>(() => emptyPropertyEditForm(new Date().getFullYear()));

  // View modal
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingProperty, setViewingProperty] = useState<Property | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProperties, setTotalProperties] = useState(0);

  const fetchProperties = async () => {
    try {
      setIsLoading(true);
      const params = propertyPageParams(currentPage, { status: filterStatus, type: filterType, promoted: filterPromoted, search: searchQuery });
      const data = await getAdminPropertyPage(params);
      setProperties(data.properties || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalProperties(data.pagination?.totalItems || 0);
    } catch {
      setError('Failed to load properties');
    } finally {
      setIsLoading(false);
    }
  };

  const load = useLatestRef(() => {
    fetchProperties();
  });
  useEffect(() => {
    load.current();
  }, [currentPage, filterStatus, filterType, filterPromoted, searchQuery, load]);

  const handleViewProperty = (property: Property) => {
    setViewingProperty(property);
    setIsViewModalOpen(true);
  };

  const handleEditProperty = (property: Property) => {
    setEditingProperty(property);
    setEditForm(propertyEditFormFrom(property, new Date().getFullYear()));
    setIsEditModalOpen(true);
  };

  const handleUpdateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProperty) return;

    // lat/lng are required on the model, so never send a half-typed or
    // out-of-range pin — leave the stored one alone instead.
    const pin = pinState(editForm.lat, editForm.lng);
    if (pin === 'invalid') {
      flashError('Enter a valid map location (latitude -90..90, longitude -180..180)');
      return;
    }

    try {
      const updateData = propertyUpdateBody(editForm, pin === 'valid');
      await updateAdminProperty(editingProperty._id, updateData);

      // Update local state instead of refetching entire list
      setProperties(prev => prev.map(p =>
        p._id === editingProperty._id ? { ...p, ...updateData } : p
      ));
      setIsEditModalOpen(false);
      setEditingProperty(null);
      flashSuccess('Property updated successfully');
    } catch {
      flashError('Failed to update property');
    }
  };

  const handleTogglePromoted = async (property: Property) => {
    const promoting = !property.isPromoted;
    try {
      await updateAdminProperty(property._id, { isPromoted: promoting });
      const now = new Date();
      setProperties(prev => prev.map(p => (p._id === property._id ? withPromotion(p, promoting, now) : p)));
      flashSuccess(`Property ${promoting ? 'promoted for 1 week' : 'unpromoted'} successfully`);
    } catch {
      flashError('Failed to update property');
    }
  };

  const handleDeleteProperty = async (propertyId: string, title: string) => {
    const confirmed = await confirm({
      title: t('admin:properties.deleteTitle', 'Delete Property'),
      message: t('admin:properties.deleteConfirm', { title, defaultValue: `Are you sure you want to delete "${title}"? This action cannot be undone.` }),
      confirmLabel: t('admin:common.delete', 'Delete'),
      cancelLabel: t('admin:common.cancel', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await deleteAdminProperty(propertyId);

      // Update local state instead of refetching entire list
      setProperties(prev => prev.filter(p => p._id !== propertyId));
      setTotalProperties(prev => prev - 1);
      flashSuccess('Property deleted successfully');
    } catch {
      flashError('Failed to delete property');
    }
  };

  return {
    // Data
    properties,
    isLoading,
    error,
    successMessage,
    stats: propertyListStats(properties, totalProperties),
    totalProperties,
    totalPages,
    currentPage,
    setCurrentPage,

    // Filters
    searchQuery,
    setSearchQuery,
    filterStatus,
    setFilterStatus,
    filterType,
    setFilterType,
    filterPromoted,
    setFilterPromoted,

    // View modal
    isViewModalOpen,
    setIsViewModalOpen,
    viewingProperty,

    // Edit modal
    isEditModalOpen,
    setIsEditModalOpen,
    editingProperty,
    editForm,
    setEditForm,

    // Handlers
    fetchProperties,
    handleViewProperty,
    handleEditProperty,
    handleUpdateProperty,
    handleTogglePromoted,
    handleDeleteProperty,

    // Helpers
    formatPrice: formatAdminPrice,
    formatDate: formatAdminDateTime,
    getStatusBadgeColor: propertyStatusBadge,
    getPropertyTypeLabel: propertyTypeLabel,
  };
}
