import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AchievementFormState } from './useAchievementForm';

/** The document link, with a hint or its message. */
export const DocumentUrlField: React.FC<{ form: AchievementFormState }> = ({ form }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  const { formData, setFormData, errors, setErrors } = form;
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-2">
        {t('common:achievements.form.documentUrl')}
      </label>
      <input
        type="url"
        value={formData.documentUrl}
        onChange={(e) => {
          setFormData(prev => ({ ...prev, documentUrl: e.target.value }));
          if (errors.documentUrl) setErrors(prev => ({ ...prev, documentUrl: undefined }));
        }}
        placeholder="https://..."
        aria-invalid={!!errors.documentUrl}
        aria-describedby={errors.documentUrl ? 'doc-url-error' : undefined}
        className={`w-full px-4 py-3 bg-neutral-50 border rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm sm:text-base ${errors.documentUrl ? 'border-red-400 bg-red-50/30' : 'border-neutral-200'}`}
      />
      {errors.documentUrl ? (
        <p id="doc-url-error" className="mt-1 text-xs text-red-600" role="alert">{errors.documentUrl}</p>
      ) : (
        <p className="mt-1 text-[10px] sm:text-xs text-neutral-400">
          {t('common:achievements.form.documentHint')}
        </p>
      )}
    </div>
  );
};
