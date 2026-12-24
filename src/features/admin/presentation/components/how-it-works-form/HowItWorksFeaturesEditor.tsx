import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashIcon } from '@/src/shared/icons';
import type { HowItWorksFormData } from '../../hooks/useHowItWorksManager';

/** The bullet points of a feature highlight. */
const HowItWorksFeaturesEditor: React.FC<{
  formData: HowItWorksFormData;
  addFeature: () => void;
  updateFeature: (index: number, value: string) => void;
  removeFeature: (index: number) => void;
}> = ({ formData, addFeature, updateFeature, removeFeature }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          {t('admin:ui.howItWorksManagerForm.features', 'Features (')}{formData.features.length})
        </label>
        <button
          type="button"
          onClick={addFeature}
          className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
        >
          <PlusIcon className="w-4 h-4" />
          {t('admin:howItWorks.addFeature')}
        </button>
      </div>

      <div className="space-y-2">
        {formData.features.map((feature, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              value={feature}
              onChange={(e) => updateFeature(index, e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder={t('admin:ui.howItWorksManagerForm.featureDescription', 'Feature description')}
            />
            <button
              type="button"
              onClick={() => removeFeature(index)}
              className="p-2 text-red-500 hover:text-red-700"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        ))}

        {formData.features.length === 0 && (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <p className="text-sm">{t('admin:howItWorks.noFeaturesAdded')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HowItWorksFeaturesEditor;
