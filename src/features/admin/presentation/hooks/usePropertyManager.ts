import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { getAdminPropertyPage, updateAdminProperty, deleteAdminProperty } from '../../data/propertyAdminApi';
import { adminKeys } from '../../data/adminKeys';
import type { Property, PropertyEditForm } from '../../domain/adminProperty';
import {
  emptyPropertyEditForm, formatAdminDateTime, formatAdminPrice, pinState, propertyEditFormFrom, propertyListStats,
  propertyPageParams, propertyStatusBadge, propertyTypeLabel, propertyUpdateBody, withPromotion,
} from '../../domain/adminPropertyList';
import { useFlashMessages } from './useFlashMessages';
export type { PropertyImage, Property, PropertyEditForm } from '../../domain/adminProperty';

type Page = Awaited<ReturnType<typeof getAdminPropertyPage>>;
const NO_PROPERTIES: Property[] = [];

/**
 * The admin property table: one page of listings for the filters (a query;
 * the last page stays shown while the next loads), the view and edit
 * windows, and save, promote and delete, which update the cached rows in
 * place rather than reloading.
 */
export function usePropertyManager() {
  const { t } = useTranslation(['admin']);
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const { error: flashMessage, successMessage, flashError, flashSuccess } = useFlashMessages();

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
  const filters = { status: filterStatus, type: filterType, promoted: filterPromoted, search: searchQuery };
  const listKey = adminKeys.propertiesList({ page: currentPage, ...filters });
  const list = useQuery({
    queryKey: listKey,
    queryFn: () => getAdminPropertyPage(propertyPageParams(currentPage, filters)),
    placeholderData: keepPreviousData,
  });
  const properties = list.data?.properties || NO_PROPERTIES;
  const totalPages = list.data?.pagination?.totalPages || 1;
  const totalProperties = list.data?.pagination?.totalItems || 0;
  // As before: loading while any load of the page runs, and a failed load says so.
  const isLoading = list.isFetching;
  const error = flashMessage ?? (list.isError ? 'Failed to load properties' : null);

  /** Changes the shown page's cached rows (and its total) without reloading it. */
  const updateRows = (change: (rows: Property[]) => Property[], totalChange = 0) =>
    queryClient.setQueryData<Page>(listKey, (old) => old && {
      ...old,
      properties: change(old.properties || []),
      ...(totalChange && { pagination: { ...old.pagination, totalItems: (old.pagination?.totalItems || 0) + totalChange } }),
    });

  /** Reloads the property lists (the refresh button). */
  const fetchProperties = () => queryClient.invalidateQueries({ queryKey: adminKeys.properties() });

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

      // Update the cached rows instead of refetching the entire list
      updateRows(rows => rows.map(p =>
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
      updateRows(rows => rows.map(p => (p._id === property._id ? withPromotion(p, promoting, now) : p)));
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

      // Update the cached rows instead of refetching the entire list
      updateRows(rows => rows.filter(p => p._id !== propertyId), -1);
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
