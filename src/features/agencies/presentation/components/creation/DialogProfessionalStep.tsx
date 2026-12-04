import React from 'react';
import { useTranslation } from 'react-i18next';
import { BALKAN_LANGUAGES } from './dialogOptions';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import { dialogInputClass, DIALOG_LABEL as labelCls } from './dialogStyles';

/** Step 4: licence, years in business and the languages spoken. */
const DialogProfessionalStep: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { formData, set, isCreating, toggleLanguage, fieldErrors } = dialog;
  const inputCls = (field: string) => dialogInputClass(fieldErrors, field);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>{t('agents:agencyCreation.fields.licenseNumber', 'Agent License Number')}</label>
          <input
            type="text"
            value={formData.licenseNumber}
            onChange={e => set('licenseNumber', e.target.value)}
            placeholder={t('common:ui.agencyCreationModal.eGRe123456', 'e.g., RE-123456')}
            className={inputCls('licenseNumber')}
            disabled={isCreating}
          />
          <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.licenseNumber', 'Your official real estate license')}</p>
        </div>
        <div>
          <label className={labelCls}>{t('agents:agencyCreation.fields.yearsInBusiness', 'Years in Business')}</label>
          <input
            type="number"
            value={formData.yearsInBusiness}
            onChange={e => set('yearsInBusiness', e.target.value)}
            placeholder="e.g., 5"
            min="0"
            max="100"
            className={inputCls('yearsInBusiness')}
            disabled={isCreating}
          />
          <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.yearsInBusiness', 'How long you\'ve been in real estate')}</p>
        </div>
      </div>
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.languages', 'Languages Spoken')}</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {BALKAN_LANGUAGES.map(lang => (
            <button
              key={lang}
              type="button"
              onClick={() => toggleLanguage(lang)}
              disabled={isCreating}
              className={`px-3 py-1.5 text-xs rounded-full border transition-all disabled:opacity-50 ${
                formData.languages.includes(lang)
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400 hover:text-blue-600'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-2">{t('agents:agencyCreation.hints.languages', 'Select all languages your team can communicate in')}</p>
      </div>
    </div>
  );
};

export default DialogProfessionalStep;
