import React from 'react';
import { useTranslation } from 'react-i18next';

/** Whether the credential shows on the agent's public profile. */
const VisibilityToggle: React.FC<{ isPublic: boolean; onToggle: () => void }> = ({ isPublic, onToggle }) => {
  const { t } = useTranslation(['agents']);
  const label = t('profilePage.credentials.form.publicVisibility', 'Public visibility');
  return (
    <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl">
      <div>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        <p className="text-[11px] text-gray-400">{t('profilePage.credentials.form.publicVisibilityDesc', 'Show this on your public profile')}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isPublic}
        aria-label={label}
        onClick={onToggle}
        className={`relative w-11 h-6 rounded-full transition-colors ${isPublic ? 'bg-blue-600' : 'bg-gray-300'}`}
      >
        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${isPublic ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
};

export default VisibilityToggle;
