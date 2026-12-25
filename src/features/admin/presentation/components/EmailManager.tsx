import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useEmailManager } from '../hooks/useEmailManager';
import { EditEmailModal } from './email/EditEmailModal';
import { PreviewEmailModal } from './email/PreviewEmailModal';
import { TestEmailModal } from './email/TestEmailModal';
import EmailManagerHeader from './email/EmailManagerHeader';
import EmailFilters from './email/EmailFilters';
import EmailCategoryGroup from './email/EmailCategoryGroup';

/** The admin's email templates: filters, the templates by category, and the edit, preview and test windows. */
const EmailManager: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedStatus,
    setSelectedStatus,
    selectedEmail,
    setSelectedEmail,
    isEditModalOpen,
    setIsEditModalOpen,
    isPreviewModalOpen,
    setIsPreviewModalOpen,
    isTestModalOpen,
    setIsTestModalOpen,
    previewHtml,
    setPreviewHtml,
    previewSubject,
    testEmail,
    setTestEmail,
    editForm,
    setEditForm,
    isLoading,
    error,
    refetch,
    isRefetching,
    updateMutation,
    toggleMutation,
    resetMutation,
    resetAllMutation,
    syncMissingMutation,
    sendTestMutation,
    previewMutation,
    filteredEmails,
    groupedEmails,
    categoryStats,
    handleOpenEdit,
    handleSaveEdit,
    handleToggleStatus,
    handleReset,
    handleResetAll,
    handleSyncMissing,
    handlePreview,
    handleOpenTestModal,
    handleSendTest,
  } = useEmailManager();
  const { t } = useTranslation(['admin', 'common']);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {t('admin:emailManager.failedToLoad')}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <EmailManagerHeader
        refetch={refetch}
        isRefetching={isRefetching}
        handleSyncMissing={handleSyncMissing}
        syncMissingMutation={syncMissingMutation}
        handleResetAll={handleResetAll}
        resetAllMutation={resetAllMutation}
      />

      {/* Filters */}
      <EmailFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        categoryStats={categoryStats}
      />

      {/* Email List by Category */}
      <div className="space-y-6">
        {Object.entries(groupedEmails).map(([category, categoryEmails]) => (
          <EmailCategoryGroup
            key={category}
            category={category}
            categoryEmails={categoryEmails}
            actions={{ handlePreview, previewMutation, handleOpenTestModal, handleOpenEdit, handleToggleStatus, toggleMutation, handleReset, resetMutation }}
          />
        ))}
      </div>

      {filteredEmails.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <SoftIcon name="envelope" className="w-12 h-12 mx-auto mb-4" />
          <p className="text-gray-500">{t('admin:emailManager.noEmailsFound')}</p>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedEmail && (
        <EditEmailModal
          selectedEmail={selectedEmail}
          editForm={editForm}
          setEditForm={setEditForm}
          onSave={handleSaveEdit}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedEmail(null);
          }}
          isSaving={updateMutation.isPending}
        />
      )}

      {/* Preview Modal */}
      {isPreviewModalOpen && (
        <PreviewEmailModal
          previewSubject={previewSubject}
          previewHtml={previewHtml}
          onClose={() => {
            setIsPreviewModalOpen(false);
            setPreviewHtml('');
          }}
        />
      )}

      {/* Test Email Modal */}
      {isTestModalOpen && selectedEmail && (
        <TestEmailModal
          selectedEmail={selectedEmail}
          testEmail={testEmail}
          setTestEmail={setTestEmail}
          onSend={handleSendTest}
          onClose={() => {
            setIsTestModalOpen(false);
            setSelectedEmail(null);
          }}
          isSending={sendTestMutation.isPending}
        />
      )}
    </div>
  );
};

export default EmailManager;
