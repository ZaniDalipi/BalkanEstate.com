import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { usePropertyManager } from '../hooks/usePropertyManager';
import { PropertyViewModal, PropertyEditModal } from './PropertyManagerDetail';
import PropertyStatsHeader from './property-list/PropertyStatsHeader';
import PropertyFilters from './property-list/PropertyFilters';
import PropertyTable from './property-list/PropertyTable';

/** The admin's property list: counts, filters, the table and the view and edit windows. */
const PropertyManager: React.FC = () => {
  const { t } = useTranslation(['admin']);

  const {
    properties,
    isLoading,
    error,
    successMessage,
    stats,
    totalProperties,
    totalPages,
    currentPage,
    setCurrentPage,
    searchQuery,
    setSearchQuery,
    filterStatus,
    setFilterStatus,
    filterType,
    setFilterType,
    filterPromoted,
    setFilterPromoted,
    isViewModalOpen,
    setIsViewModalOpen,
    viewingProperty,
    isEditModalOpen,
    setIsEditModalOpen,
    editingProperty,
    editForm,
    setEditForm,
    fetchProperties,
    handleViewProperty,
    handleEditProperty,
    handleUpdateProperty,
    handleTogglePromoted,
    handleDeleteProperty,
    formatPrice,
    formatDate,
    getStatusBadgeColor,
    getPropertyTypeLabel,
  } = usePropertyManager();

  if (isLoading && properties.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('admin:properties.loading', 'Loading properties...')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <PropertyStatsHeader totalProperties={totalProperties} stats={stats} fetchProperties={fetchProperties} />

      {/* Filters */}
      <PropertyFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        filterType={filterType}
        setFilterType={setFilterType}
        filterPromoted={filterPromoted}
        setFilterPromoted={setFilterPromoted}
      />


      {/* Success/Error Messages */}
      {successMessage && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-green-800 flex items-center gap-3">
          <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
          {successMessage}
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 flex items-center gap-3">
          <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Properties Table */}
      <PropertyTable
        properties={properties}
        isLoading={isLoading}
        currentPage={currentPage}
        totalPages={totalPages}
        totalProperties={totalProperties}
        setCurrentPage={setCurrentPage}
        actions={{
          handleViewProperty, handleTogglePromoted, handleEditProperty, handleDeleteProperty,
          formatPrice, formatDate, getStatusBadgeColor, getPropertyTypeLabel,
        }}
      />

      {/* View Modal */}
      {isViewModalOpen && viewingProperty && (
        <PropertyViewModal
          property={viewingProperty}
          onClose={() => setIsViewModalOpen(false)}
          formatPrice={formatPrice}
          formatDate={formatDate}
          getStatusBadgeColor={getStatusBadgeColor}
          getPropertyTypeLabel={getPropertyTypeLabel}
        />
      )}

      {/* Edit Modal */}
      {isEditModalOpen && editingProperty && (
        <PropertyEditModal
          property={editingProperty}
          editForm={editForm}
          setEditForm={setEditForm}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={handleUpdateProperty}
        />
      )}
    </div>
  );
};

export default PropertyManager;
