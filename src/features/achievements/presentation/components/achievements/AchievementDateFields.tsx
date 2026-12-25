import React from 'react';
import { useTranslation } from 'react-i18next';
import { applyDateChange } from './applyDateChange';
import type { AchievementFormState } from './useAchievementForm';

/** Date received and expiry date, formatted DD/MM/YYYY as typed. */
export const AchievementDateFields: React.FC<{ form: AchievementFormState }> = ({ form }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  const { formData, setFormData, errors, setErrors } = form;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-2">
          {t('common:achievements.form.dateReceived')} *
        </label>
        <input
          type="text"
          value={formData.dateReceived}
          onChange={(e) => applyDateChange(e, (v) => {
            setFormData(prev => ({ ...prev, dateReceived: v }));
            if (errors.dateReceived) setErrors(prev => ({ ...prev, dateReceived: undefined }));
            if (errors.expiryDate) setErrors(prev => ({ ...prev, expiryDate: undefined }));
          })}
          placeholder={t('common:ui.achievementsSection.ddMmYyyy', 'DD/MM/YYYY')}
          maxLength={10}
          inputMode="numeric"
          aria-invalid={!!errors.dateReceived}
          aria-describedby={errors.dateReceived ? 'date-received-error' : undefined}
          className={`w-full px-4 py-3 bg-neutral-50 border rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm sm:text-base ${errors.dateReceived ? 'border-red-400 bg-red-50/30' : 'border-neutral-200'}`}
        />
        {errors.dateReceived && (
          <p id="date-received-error" className="mt-1 text-xs text-red-600" role="alert">{errors.dateReceived}</p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-2">
          {t('common:achievements.form.expiryDate')}
        </label>
        <input
          type="text"
          value={formData.expiryDate}
          onChange={(e) => applyDateChange(e, (v) => {
            setFormData(prev => ({ ...prev, expiryDate: v }));
            if (errors.expiryDate) setErrors(prev => ({ ...prev, expiryDate: undefined }));
          })}
          placeholder={t('common:ui.achievementsSection.ddMmYyyy', 'DD/MM/YYYY')}
          maxLength={10}
          inputMode="numeric"
          aria-invalid={!!errors.expiryDate}
          aria-describedby={errors.expiryDate ? 'expiry-error' : undefined}
          className={`w-full px-4 py-3 bg-neutral-50 border rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm sm:text-base ${errors.expiryDate ? 'border-red-400 bg-red-50/30' : 'border-neutral-200'}`}
        />
        {errors.expiryDate && (
          <p id="expiry-error" className="mt-1 text-xs text-red-600" role="alert">{errors.expiryDate}</p>
        )}
      </div>
    </div>
  );
};
