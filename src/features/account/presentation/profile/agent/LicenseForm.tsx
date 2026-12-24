import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { LICENSE_COUNTRIES, type LicenseSubmission } from '@/src/features/credentials';

const FIELD = 'w-full px-3 py-2.5 border border-blue-200 rounded-xl text-sm bg-white/60 backdrop-blur-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all';

/** The inline licence form: country (with its expected format) and number, sent for review. */
const LicenseForm: React.FC<{ license: LicenseSubmission; onCancel: () => void }> = ({ license, onCancel }) => {
  const { t } = useTranslation(['account', 'common']);
  return (
    <div className="p-4 bg-blue-50/80 backdrop-blur-sm border border-blue-200/50 rounded-xl space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-blue-800">{t('agent.submitLicenseTitle', 'Submit Your License')}</p>
        <button type="button" onClick={onCancel} aria-label={t('common:close', 'Close')} className="p-2.5 -m-2.5 text-blue-400 hover:text-blue-600 transition-colors">
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="licenseCountry" className="block text-xs font-semibold text-blue-800 mb-1">{t('agent.licenseCountry', 'Country')}</label>
          <select id="licenseCountry" value={license.country} onChange={(e) => license.changeCountry(e.target.value)} className={FIELD}>
            <option value="">{t('agent.selectCountry', 'Select country...')}</option>
            {LICENSE_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{t(`common:countryByCode.${c.code}`, c.name)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="licenseNumber" className="block text-xs font-semibold text-blue-800 mb-1">{t('agent.licenseNumber', 'License Number')}</label>
          <input
            id="licenseNumber"
            type="text"
            value={license.licenseNumber}
            onChange={(e) => license.changeNumber(e.target.value)}
            className={`${FIELD} font-mono`}
            placeholder={license.formatHint || t('agent.enterLicenseNumber', 'Enter your license number')}
          />
          {license.formatHint && (
            <p className="mt-1 text-[11px] text-blue-500">{t('agent.formatHint', 'Expected format')}: {license.formatHint}</p>
          )}
        </div>
      </div>

      {license.error && (
        <div role="alert" className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <XMarkIcon className="w-4 h-4 text-red-500 flex-shrink-0" />
          <p className="text-xs text-red-700 font-medium">{license.error}</p>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors">
          {t('common.cancel', 'Cancel')}
        </button>
        <button
          type="button"
          onClick={() => void license.submit()}
          disabled={license.submitting || !license.canSubmit}
          className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
        >
          {license.submitting && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          {t('agent.submitForReview', 'Submit for Review')}
        </button>
      </div>
    </div>
  );
};

export default LicenseForm;
