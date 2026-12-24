import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SiteContent, Step, FAQ, HowItWorksFormData } from '../hooks/useHowItWorksManager';
import ContentTypePicker from './how-it-works-form/ContentTypePicker';
import HowItWorksTextFields from './how-it-works-form/HowItWorksTextFields';
import HowItWorksPlacementFields from './how-it-works-form/HowItWorksPlacementFields';
import HowItWorksVideoFields from './how-it-works-form/HowItWorksVideoFields';
import HowItWorksStepsEditor from './how-it-works-form/HowItWorksStepsEditor';
import HowItWorksFaqEditor from './how-it-works-form/HowItWorksFaqEditor';
import HowItWorksFeaturesEditor from './how-it-works-form/HowItWorksFeaturesEditor';

interface HowItWorksManagerFormProps {
  editingItem: SiteContent | null;
  formData: HowItWorksFormData;
  setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>>;
  /** Validation or save error, shown inside the form. */
  formError: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  addStep: () => void;
  updateStep: (index: number, field: keyof Step, value: Step[keyof Step]) => void;
  removeStep: (index: number) => void;
  moveStep: (index: number, direction: 'up' | 'down') => void;
  addFAQ: () => void;
  updateFAQ: (index: number, field: keyof FAQ, value: FAQ[keyof FAQ]) => void;
  removeFAQ: (index: number) => void;
  addFeature: () => void;
  updateFeature: (index: number, value: string) => void;
  removeFeature: (index: number) => void;
}

const HowItWorksManagerForm: React.FC<HowItWorksManagerFormProps> = ({
  editingItem,
  formData,
  setFormData,
  formError,
  onClose,
  onSubmit,
  addStep,
  updateStep,
  removeStep,
  moveStep,
  addFAQ,
  updateFAQ,
  removeFAQ,
  addFeature,
  updateFeature,
  removeFeature,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-xl font-semibold">
            {editingItem ? t('admin:howItWorks.editContent') : t('admin:howItWorks.addNewContent')}
          </h2>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-6">
          <ContentTypePicker formData={formData} setFormData={setFormData} />
          <HowItWorksTextFields formData={formData} setFormData={setFormData} />
          <HowItWorksPlacementFields formData={formData} setFormData={setFormData} />

          {formData.contentType === 'video' && <HowItWorksVideoFields formData={formData} setFormData={setFormData} />}
          {formData.contentType === 'guide' && (
            <HowItWorksStepsEditor formData={formData} addStep={addStep} updateStep={updateStep} removeStep={removeStep} moveStep={moveStep} />
          )}
          {formData.contentType === 'faq' && (
            <HowItWorksFaqEditor formData={formData} addFAQ={addFAQ} updateFAQ={updateFAQ} removeFAQ={removeFAQ} />
          )}
          {formData.contentType === 'feature' && (
            <HowItWorksFeaturesEditor formData={formData} addFeature={addFeature} updateFeature={updateFeature} removeFeature={removeFeature} />
          )}

          {formError && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              {t('common:cancel')}
            </button>
            <button
              type="submit"
              disabled={
                !formData.key ||
                !formData.title ||
                (formData.contentType === 'video' && !formData.url) ||
                (formData.contentType === 'guide' && formData.steps.length === 0) ||
                (formData.contentType === 'faq' && formData.faqs.length === 0)
              }
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingItem ? t('common:saveChanges') : t('admin:howItWorks.addContent')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HowItWorksManagerForm;
