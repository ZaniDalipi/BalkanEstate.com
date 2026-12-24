import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon } from '@/src/shared/icons';
import { LICENSE_COUNTRIES } from '../../../domain/license';
import type { LicenseSubmission } from '../../hooks/useLicenseSubmission';

const TONE = {
  red: { rule: 'border-red-200', label: 'text-red-800', field: 'border-red-200 focus:ring-red-500/20 focus:border-red-500', hint: 'text-red-500', cancel: 'text-red-700 border-red-200 hover:bg-red-100', submit: 'bg-red-600 hover:bg-red-700' },
  blue: { rule: 'border-blue-200', label: 'text-blue-800', field: 'border-blue-200 focus:ring-blue-500/20 focus:border-blue-500', hint: 'text-blue-500', cancel: 'text-blue-700 border-blue-200 hover:bg-blue-100', submit: 'bg-blue-600 hover:bg-blue-700' },
};

/** Country and licence number, sent for an admin's review; red when resubmitting a rejected licence. */
const LicenseForm: React.FC<{ license: LicenseSubmission; tone: keyof typeof TONE }> = ({ license, tone }) => {
  const { t } = useTranslation(['agents', 'common']);
  const c = TONE[tone];
  const countryId = useId();
  const numberId = useId();
  return (
    <div className={`mt-4 pt-4 border-t ${c.rule} space-y-3`}>
      <div>
        <label htmlFor={countryId} className={`block text-xs font-semibold ${c.label} mb-1`}>
          {t('profilePage.credentials.license.country', 'Country')}
        </label>
        <select
          id={countryId}
          value={license.country}
          onChange={(e) => license.changeCountry(e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 ${c.field}`}
        >
          <option value="">{t('profilePage.credentials.license.selectCountry', 'Select country...')}</option>
          {LICENSE_COUNTRIES.map((country) => (
            <option key={country.code} value={country.code}>{t(`common:countryByCode.${country.code}`, country.name)}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={numberId} className={`block text-xs font-semibold ${c.label} mb-1`}>
          {t('profilePage.credentials.license.licenseNumber', 'License Number')}
        </label>
        <input
          id={numberId}
          type="text"
          value={license.licenseNumber}
          onChange={(e) => license.changeNumber(e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 ${c.field}`}
          placeholder={license.formatHint || t('profilePage.credentials.license.enterLicense', 'Enter your license number')}
        />
        {license.formatHint && (
          <p className={`mt-1 text-[11px] ${c.hint}`}>
            {t('profilePage.credentials.license.formatHint', 'Expected format')}: {license.formatHint}
          </p>
        )}
      </div>
      {license.error && (
        <div role="alert" className="flex items-center gap-1.5 text-xs text-red-600 font-medium">
          <ExclamationTriangleIcon className="w-3.5 h-3.5" />
          {license.error}
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={license.cancel} className={`px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors ${c.cancel}`}>
          {t('profilePage.credentials.license.cancel', 'Cancel')}
        </button>
        <button
          type="button"
          onClick={license.submit}
          disabled={license.submitting || !license.canSubmit}
          className={`px-3 py-1.5 text-xs font-semibold text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 ${c.submit}`}
        >
          {license.submitting && <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          {t('profilePage.credentials.license.submit', 'Submit for Review')}
        </button>
      </div>
    </div>
  );
};

export default LicenseForm;
