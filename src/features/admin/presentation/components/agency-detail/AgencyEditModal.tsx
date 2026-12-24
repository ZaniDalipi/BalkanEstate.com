import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import type { AgencyEditForm } from '../../hooks/useAgencyManager';
import AgencyEditBasicFields from './AgencyEditBasicFields';
import AgencyEditLocationAndSocial from './AgencyEditLocationAndSocial';
import AgencyEditProfileFields from './AgencyEditProfileFields';

export interface AgencyEditModalProps {
  setIsEditModalOpen: (open: boolean) => void;
  editForm: AgencyEditForm;
  setEditForm: React.Dispatch<React.SetStateAction<AgencyEditForm>>;
  handleUpdateAgency: (e: React.FormEvent) => void;
}

/** The admin's edit window for one agency. */
const AgencyEditModal: React.FC<AgencyEditModalProps> = ({ setIsEditModalOpen, editForm, setEditForm, handleUpdateAgency }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 className="text-xl font-bold">{t('admin:agencyManager.editAgency')}</h3>
          <button onClick={() => setIsEditModalOpen(false)}>
            <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-700" />
          </button>
        </div>

        <form onSubmit={handleUpdateAgency} className="p-6 space-y-4">
          <AgencyEditBasicFields editForm={editForm} setEditForm={setEditForm} />
          <AgencyEditLocationAndSocial editForm={editForm} setEditForm={setEditForm} />
          <AgencyEditProfileFields editForm={editForm} setEditForm={setEditForm} />

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-xs text-yellow-800">
              <strong>{t('common:note')}:</strong> {t('admin:agencyManager.editNote')}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              {t('common:cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              {t('common:saveChanges')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AgencyEditModal;
