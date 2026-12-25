import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashIcon, ChevronUpIcon, ChevronDownIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { HowItWorksFormData, Step } from '../../hooks/useHowItWorksManager';
import { ICON_OPTIONS } from '../../../domain/howItWorksContent';

/** The steps of a guide: add, edit, reorder and remove. */
const HowItWorksStepsEditor: React.FC<{
  formData: HowItWorksFormData;
  addStep: () => void;
  updateStep: (index: number, field: keyof Step, value: Step[keyof Step]) => void;
  removeStep: (index: number) => void;
  moveStep: (index: number, direction: 'up' | 'down') => void;
}> = ({ formData, addStep, updateStep, removeStep, moveStep }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          {t('admin:ui.howItWorksManagerForm.steps', 'Steps (')}{formData.steps.length})
        </label>
        <button
          type="button"
          onClick={addStep}
          className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
        >
          <PlusIcon className="w-4 h-4" />
          {t('admin:howItWorks.addStep')}
        </button>
      </div>

      <div className="space-y-4">
        {formData.steps.map((step, index) => (
          <div
            key={index}
            className="p-4 bg-gray-50 rounded-xl border border-gray-200"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="flex items-center gap-2">
                <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                  {step.stepNumber}
                </span>
                <span className="font-medium text-gray-700">{t('admin:ui.howItWorksManagerForm.step', 'Step')} {step.stepNumber}</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveStep(index, 'up')}
                  disabled={index === 0}
                  className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                >
                  <ChevronUpIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveStep(index, 'down')}
                  disabled={index === formData.steps.length - 1}
                  className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                >
                  <ChevronDownIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeStep(index)}
                  className="p-1 text-red-500 hover:text-red-700"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={step.title}
                onChange={(e) => updateStep(index, 'title', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                placeholder={t('admin:ui.howItWorksManagerForm.stepTitle', 'Step title')}
              />
              <textarea
                value={step.description}
                onChange={(e) => updateStep(index, 'description', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows={2}
                placeholder={t('admin:ui.howItWorksManagerForm.stepDescription', 'Step description')}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={step.icon || 'check'}
                  onChange={(e) => updateStep(index, 'icon', e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  {ICON_OPTIONS.map((icon) => (
                    <option key={icon.id} value={icon.id}>
                      {t(`admin:lists.howItWorksIcons.${icon.id}`, icon.label)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={step.duration || ''}
                  onChange={(e) => updateStep(index, 'duration', e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  placeholder={t('admin:ui.howItWorksManagerForm.durationEG2Mins', 'Duration (e.g., 2 mins)')}
                />
              </div>
            </div>
          </div>
        ))}

        {formData.steps.length === 0 && (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <SoftIcon name="clipboard" className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm">{t('admin:howItWorks.noStepsAdded')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HowItWorksStepsEditor;
