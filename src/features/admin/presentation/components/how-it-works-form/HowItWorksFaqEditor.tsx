import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { HowItWorksFormData, FAQ } from '../../hooks/useHowItWorksManager';

/** The questions and answers of an FAQ section. */
const HowItWorksFaqEditor: React.FC<{
  formData: HowItWorksFormData;
  addFAQ: () => void;
  updateFAQ: (index: number, field: keyof FAQ, value: FAQ[keyof FAQ]) => void;
  removeFAQ: (index: number) => void;
}> = ({ formData, addFAQ, updateFAQ, removeFAQ }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          {t('admin:ui.howItWorksManagerForm.faqs', 'FAQs (')}{formData.faqs.length})
        </label>
        <button
          type="button"
          onClick={addFAQ}
          className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
        >
          <PlusIcon className="w-4 h-4" />
          {t('admin:howItWorks.addFaq')}
        </button>
      </div>

      <div className="space-y-4">
        {formData.faqs.map((faq, index) => (
          <div
            key={index}
            className="p-4 bg-gray-50 rounded-xl border border-gray-200"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium text-gray-700">{t('admin:ui.howItWorksManagerForm.question', 'Question')} {index + 1}</span>
              <button
                type="button"
                onClick={() => removeFAQ(index)}
                className="p-1 text-red-500 hover:text-red-700"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={faq.question}
                onChange={(e) => updateFAQ(index, 'question', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                placeholder={t('admin:ui.howItWorksManagerForm.question', 'Question')}
              />
              <textarea
                value={faq.answer}
                onChange={(e) => updateFAQ(index, 'answer', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows={3}
                placeholder={t('admin:ui.howItWorksManagerForm.answer', 'Answer')}
              />
            </div>
          </div>
        ))}

        {formData.faqs.length === 0 && (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <SoftIcon name="chat" className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm">{t('admin:howItWorks.noFaqsAdded')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HowItWorksFaqEditor;
