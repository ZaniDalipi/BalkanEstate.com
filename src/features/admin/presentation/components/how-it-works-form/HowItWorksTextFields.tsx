import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HowItWorksFormData } from '../../hooks/useHowItWorksManager';

/** The key, title and description fields. */
const HowItWorksTextFields: React.FC<{ formData: HowItWorksFormData; setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>> }> = ({ formData, setFormData }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Key */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:howItWorks.key')}
        </label>
        <input
          type="text"
          value={formData.key}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, key: e.target.value }))
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder={t('admin:ui.howItWorksManagerForm.eGGettingStartedCreate', 'e.g., getting-started-create-account')}
          required
        />
      </div>

      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:howItWorks.titleLabel')}
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, title: e.target.value }))
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder={t('admin:ui.howItWorksManagerForm.eGHowToCreate', 'e.g., How to Create an Account')}
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:howItWorks.description')}
        </label>
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, description: e.target.value }))
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          rows={2}
          placeholder={t('admin:ui.howItWorksManagerForm.briefDescriptionOfTheContent', 'Brief description of the content')}
        />
      </div>
    </>
  );
};

export default HowItWorksTextFields;
