import React from 'react';
import { User, UserEditForm } from '../hooks/useUserManager';
import UserViewModal from './user-detail/UserViewModal';
import UserEditModal from './user-detail/UserEditModal';

interface UserManagerDetailProps {
  // Detail modal
  isDetailModalOpen: boolean;
  setIsDetailModalOpen: (open: boolean) => void;
  viewingUser: User | null;
  // Edit modal
  isEditModalOpen: boolean;
  setIsEditModalOpen: (open: boolean) => void;
  editingUser: User | null;
  editForm: UserEditForm;
  setEditForm: (form: UserEditForm) => void;
  handleUpdateUser: (e: React.FormEvent) => void;
  handleEditUser: (user: User) => void;
  formatDate: (dateString: string) => string;
  formatDateTime: (dateString: string) => string;
  getRoleBadgeColor: (role: string) => string;
  // Callback to refresh user data after updates
  onUserUpdated?: () => void;
  /** Why the last save was refused, shown inside the edit dialog. */
  editError?: string | null;
}

const UserManagerDetail: React.FC<UserManagerDetailProps> = ({
  isDetailModalOpen,
  setIsDetailModalOpen,
  viewingUser,
  isEditModalOpen,
  setIsEditModalOpen,
  editingUser,
  editForm,
  setEditForm,
  handleUpdateUser,
  handleEditUser,
  formatDateTime,
  getRoleBadgeColor,
  onUserUpdated,
  editError,
}) => {
  return (
    <>
      {isDetailModalOpen && viewingUser && (
        <UserViewModal
          viewingUser={viewingUser}
          setIsDetailModalOpen={setIsDetailModalOpen}
          handleEditUser={handleEditUser}
          formatDateTime={formatDateTime}
          getRoleBadgeColor={getRoleBadgeColor}
          onUserUpdated={onUserUpdated}
        />
      )}
      {isEditModalOpen && editingUser && (
        <UserEditModal
          editingUser={editingUser}
          setIsEditModalOpen={setIsEditModalOpen}
          editForm={editForm}
          setEditForm={setEditForm}
          handleUpdateUser={handleUpdateUser}
          editError={editError}
        />
      )}
    </>
  );
};

export default UserManagerDetail;
