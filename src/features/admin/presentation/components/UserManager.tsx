import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUserManager } from '../hooks/useUserManager';
import UserManagerDetail from './UserManagerDetail';
import { ClaimSuperAdminCard } from './roles/ClaimSuperAdminCard';
import UserListHeader from './user-list/UserListHeader';
import UserTable from './user-list/UserTable';
import UserPagination from './user-list/UserPagination';

/** The admin's user list: filters, verification toggles, the table, pages and the view/edit windows. */
const UserManager: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const {
    users,
    isLoading,
    error,
    successMessage,
    isRefetching,
    refetch,
    searchQuery,
    setSearchQuery,
    filterRole,
    setFilterRole,
    filterSubscription,
    setFilterSubscription,
    filterVerification,
    setFilterVerification,
    isEditModalOpen,
    setIsEditModalOpen,
    editingUser,
    editForm,
    setEditForm,
    isDetailModalOpen,
    setIsDetailModalOpen,
    viewingUser,
    currentPage,
    setCurrentPage,
    totalPages,
    totalUsers,
    handleEditUser,
    handleViewUser,
    handleUpdateUser,
    handleToggleEmailVerification,
    handleToggleLicenseVerification,
    handleDeleteUser,
    formatDate,
    formatDateTime,
    getRoleBadgeColor,
  } = useUserManager();

  if (isLoading && users.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('admin:users.loading')}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg">
      {/* Header */}
      <UserListHeader
        totalUsers={totalUsers}
        isRefetching={isRefetching}
        refetch={refetch}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterRole={filterRole}
        setFilterRole={setFilterRole}
        filterVerification={filterVerification}
        setFilterVerification={setFilterVerification}
        filterSubscription={filterSubscription}
        setFilterSubscription={setFilterSubscription}
      />

      <ClaimSuperAdminCard />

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
      <UserTable
        users={users}
        actions={{
          handleToggleEmailVerification, handleToggleLicenseVerification, formatDate, formatDateTime, getRoleBadgeColor,
          handleViewUser, handleEditUser, handleDeleteUser,
        }}
      />

      {/* Pagination */}
      {totalPages > 1 && (
        <UserPagination currentPage={currentPage} totalPages={totalPages} setCurrentPage={setCurrentPage} />
      )}

      <UserManagerDetail
        isDetailModalOpen={isDetailModalOpen}
        setIsDetailModalOpen={setIsDetailModalOpen}
        viewingUser={viewingUser}
        isEditModalOpen={isEditModalOpen}
        setIsEditModalOpen={setIsEditModalOpen}
        editingUser={editingUser}
        editForm={editForm}
        setEditForm={setEditForm}
        handleUpdateUser={handleUpdateUser}
        handleEditUser={handleEditUser}
        formatDate={formatDate}
        formatDateTime={formatDateTime}
        getRoleBadgeColor={getRoleBadgeColor}
        onUserUpdated={refetch}
        editError={error}
      />
    </div>
  );
};

export default UserManager;
