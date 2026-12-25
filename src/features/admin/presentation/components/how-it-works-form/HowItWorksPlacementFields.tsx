import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HowItWorksFormData } from '../../hooks/useHowItWorksManager';
import { SUBSECTIONS, CATEGORIES } from '../../../domain/howItWorksContent';

/** Where the content shows and how it is labelled: subsection, category, time, difficulty and order. */
const HowItWorksPlacementFields: React.FC<{ formData: HowItWorksFormData; setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>> }> = ({ formData, setFormData }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Subsection & Category */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:howItWorks.section')}
          </label>
          <select
            value={formData.subsection}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, subsection: e.target.value }))
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {SUBSECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {t(`admin:lists.howItWorksSubsections.${s.id}`, s.label)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:howItWorks.category')}
          </label>
          <select
            value={formData.category}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, category: e.target.value }))
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {t(`admin:lists.howItWorksCategories.${c.id}`, c.label)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Estimated Time & Difficulty */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:howItWorks.estimatedTime')}
          </label>
          <input
            type="text"
            value={formData.estimatedTime}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, estimatedTime: e.target.value }))
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder={t('admin:ui.howItWorksManagerForm.eG5Mins', 'e.g., 5 mins')}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:howItWorks.difficulty')}
          </label>
          <select
            value={formData.difficulty}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, difficulty: e.target.value as typeof prev.difficulty }))
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="easy">{t('admin:ui.howItWorksManagerForm.easy', 'Easy')}</option>
            <option value="medium">{t('admin:ui.howItWorksManagerForm.medium', 'Medium')}</option>
            <option value="advanced">{t('admin:ui.howItWorksManagerForm.advanced', 'Advanced')}</option>
          </select>
        </div>
      </div>

      {/* Order */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:howItWorks.displayOrder')}
        </label>
        <input
          type="number"
          value={formData.order}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, order: parseInt(e.target.value) }))
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          min={0}
        />
      </div>
    </>
  );
};

export default HowItWorksPlacementFields;
