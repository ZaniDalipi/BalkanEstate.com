import React from 'react';
import { useTranslation } from 'react-i18next';
import { useInquiryManager } from '../hooks/useInquiryManager';
import InquiryManagerDetail from './InquiryManagerDetail';
import InquiryStatsCards from './inquiries/InquiryStatsCards';
import InquiryToolbar from './inquiries/InquiryToolbar';
import InquiryTable from './inquiries/InquiryTable';
import InquiryPagination from './inquiries/InquiryPagination';

/** The admin's inquiry inbox: counts, filters, the table, pages and the detail window. */
const InquiryManager: React.FC = () => {
  const {
    inquiries,
    stats,
    isLoading,
    error,
    successMessage,
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    isDetailModalOpen,
    setIsDetailModalOpen,
    selectedInquiry,
    adminNotes,
    setAdminNotes,
    selectedIds,
    setSelectedIds,
    currentPage,
    setCurrentPage,
    totalPages,
    totalInquiries,
    handleViewInquiry,
    updateInquiryStatus,
    saveAdminNotes,
    handleDeleteInquiry,
    handleBulkStatusUpdate,
    formatDate,
    getStatusBadgeColor,
    getTypeBadgeColor,
    toggleSelectAll,
  } = useInquiryManager();
  const { t } = useTranslation(['admin', 'common']);

  if (isLoading && inquiries.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('admin:inquiries.loading')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && <InquiryStatsCards stats={stats} />}

      <div className="bg-white rounded-lg shadow-lg">
        {/* Header */}
        <InquiryToolbar
          totalInquiries={totalInquiries}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterType={filterType}
          setFilterType={setFilterType}
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          selectedIds={selectedIds}
          handleBulkStatusUpdate={handleBulkStatusUpdate}
        />

        {/* Success/Error Messages */}
        {successMessage && (
          <div className="mx-6 mt-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800">
            {successMessage}
          </div>
        )}
        {error && (
          <div className="mx-6 mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {/* Table */}
        <InquiryTable
          inquiries={inquiries}
          toggleSelectAll={toggleSelectAll}
          actions={{ selectedIds, setSelectedIds, handleViewInquiry, handleDeleteInquiry, formatDate, getStatusBadgeColor, getTypeBadgeColor }}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <InquiryPagination currentPage={currentPage} totalPages={totalPages} setCurrentPage={setCurrentPage} />
        )}
      </div>

      {/* Detail Modal */}
      {isDetailModalOpen && selectedInquiry && (
        <InquiryManagerDetail
          inquiry={selectedInquiry}
          adminNotes={adminNotes}
          setAdminNotes={setAdminNotes}
          onClose={() => setIsDetailModalOpen(false)}
          onUpdateStatus={updateInquiryStatus}
          onSaveNotes={saveAdminNotes}
          onDelete={handleDeleteInquiry}
          formatDate={formatDate}
          getStatusBadgeColor={getStatusBadgeColor}
          getTypeBadgeColor={getTypeBadgeColor}
        />
      )}
    </div>
  );
};

export default InquiryManager;
