import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

/** No credentials yet; the agent themself is offered to add the first. */
const CredentialsEmpty: React.FC<{ onAdd?: () => void }> = ({ onAdd }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="text-center py-10 bg-gradient-to-b from-gray-50/80 to-white rounded-2xl border border-dashed border-gray-200">
      <SoftIcon name="gradCap" className="block w-14 h-14 mx-auto mb-3" />
      <p className="text-sm font-medium text-gray-500">{t('profilePage.credentials.empty.title', 'No certifications added yet')}</p>
      <p className="text-xs text-gray-400 mt-1 max-w-[240px] mx-auto">
        {t('profilePage.credentials.empty.subtitle', 'Showcase your professional qualifications and build trust with clients')}
      </p>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 font-semibold rounded-xl transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          {t('profilePage.credentials.empty.description', 'Add your first certification')}
        </button>
      )}
    </div>
  );
};

export default CredentialsEmpty;
