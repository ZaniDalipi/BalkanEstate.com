import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { HowItWorksFormData } from '../../hooks/useHowItWorksManager';

interface ContentTypeOption {
  id: string;
  label: string;
  icon: SoftIconName;
}

const CONTENT_TYPES: ContentTypeOption[] = [
  { id: 'video', label: 'Video Tutorial', icon: 'video' },
  { id: 'guide', label: 'Step-by-Step Guide', icon: 'clipboard' },
  { id: 'faq', label: 'FAQ Section', icon: 'chat' },
  { id: 'feature', label: 'Feature Highlight', icon: 'star' },
];

/** The four kinds of content an admin can add, as big toggle buttons. */
const ContentTypePicker: React.FC<{ formData: HowItWorksFormData; setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>> }> = ({ formData, setFormData }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {t('admin:howItWorks.contentType')}
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {CONTENT_TYPES.map((type) => {
          return (
            <button
              key={type.id}
              type="button"
              onClick={() => setFormData((prev) => ({ ...prev, contentType: type.id as typeof prev.contentType }))}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                formData.contentType === type.id
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <SoftIcon name={type.icon} className="w-8 h-8" />
              <span className="text-sm font-medium">{t(`admin:lists.howItWorksContentTypes.${type.id}`, type.label)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ContentTypePicker;
