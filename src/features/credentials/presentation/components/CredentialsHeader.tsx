import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';

/** The section's title, how many credentials there are, and Add for the agent themself. */
const CredentialsHeader: React.FC<{ count: number; onAdd?: () => void }> = ({ count, onAdd }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2.5">
        <SoftIcon name="gradCap" className="w-8 h-8 flex-shrink-0" />
        <div>
          <h3 className="text-base font-bold text-gray-900 leading-tight">
            {t('profilePage.credentials.professionalCertifications')}
          </h3>
          <p className="text-[11px] text-gray-400 font-medium">
            {t('profilePage.credentials.credentialCount', '{{count}} credentials', { count })}
          </p>
        </div>
      </div>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.97]"
        >
          <PlusIcon className="w-4 h-4" />
          {t('profilePage.credentials.addCredential', 'Add')}
        </button>
      )}
    </div>
  );
};

export default CredentialsHeader;
