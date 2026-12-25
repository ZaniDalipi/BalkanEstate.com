import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AchievementFormState } from './useAchievementForm';

/** Title, issuing organization and description; typing clears that field's message and the submit error. */
export const AchievementTextFields: React.FC<{ form: AchievementFormState }> = ({ form }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  const { formData, setFormData, errors, setErrors, submitError, setSubmitError } = form;
  return (
    <>
      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-2">
          {t('common:achievements.form.title')} *
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => {
            setFormData(prev => ({ ...prev, title: e.target.value }));
            if (errors.title) setErrors(prev => ({ ...prev, title: undefined }));
            if (submitError) setSubmitError(null);
          }}
          placeholder={t('common:achievements.form.titlePlaceholder')}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? 'title-error' : undefined}
          className={`w-full px-4 py-3 bg-neutral-50 border rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm sm:text-base ${errors.title ? 'border-red-400 bg-red-50/30' : 'border-neutral-200'}`}
        />
        {errors.title && (
          <p id="title-error" className="mt-1 text-xs text-red-600" role="alert">{errors.title}</p>
        )}
      </div>

      {/* Issuing Organization */}
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-2">
          {t('common:achievements.form.organization')} *
        </label>
        <input
          type="text"
          value={formData.issuingOrganization}
          onChange={(e) => {
            setFormData(prev => ({ ...prev, issuingOrganization: e.target.value }));
            if (errors.issuingOrganization) setErrors(prev => ({ ...prev, issuingOrganization: undefined }));
            if (submitError) setSubmitError(null);
          }}
          placeholder={t('common:achievements.form.organizationPlaceholder')}
          aria-invalid={!!errors.issuingOrganization}
          aria-describedby={errors.issuingOrganization ? 'org-error' : undefined}
          className={`w-full px-4 py-3 bg-neutral-50 border rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm sm:text-base ${errors.issuingOrganization ? 'border-red-400 bg-red-50/30' : 'border-neutral-200'}`}
        />
        {errors.issuingOrganization && (
          <p id="org-error" className="mt-1 text-xs text-red-600" role="alert">{errors.issuingOrganization}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-2">
          {t('common:achievements.form.description')}
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          placeholder={t('common:achievements.form.descriptionPlaceholder')}
          rows={3}
          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none text-sm sm:text-base"
        />
      </div>
    </>
  );
};
