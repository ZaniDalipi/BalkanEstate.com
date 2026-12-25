import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { ACHIEVEMENT_TYPES } from '../../../domain/achievementBadge';
import type { AchievementFormState } from './useAchievementForm';

/** The five kinds, as icon buttons. */
export const AchievementTypePicker: React.FC<{ form: AchievementFormState }> = ({ form }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  const { formData, setFormData } = form;
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-2">
        {t('common:achievements.form.type')} *
      </label>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {ACHIEVEMENT_TYPES.map(({ value, icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFormData(prev => ({ ...prev, type: value }))}
            className={`flex flex-col items-center gap-1.5 p-2.5 sm:p-3 rounded-xl border-2 transition-all ${
              formData.type === value
                ? 'border-amber-400 bg-amber-50/80'
                : 'border-neutral-200 hover:border-neutral-300'
            }`}
          >
            <SoftIcon name={icon} className={`w-6 h-6 sm:w-7 sm:h-7 ${formData.type === value ? '' : 'opacity-60'}`} />
            <span className={`text-[10px] sm:text-xs font-medium ${formData.type === value ? 'text-amber-700' : 'text-neutral-500'}`}>
              {t(`common:achievements.types.${value}`)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
