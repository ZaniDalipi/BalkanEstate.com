import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { AGENCY_TYPES } from './createOptions';
import { inputClasses, labelClasses } from './createFormStyles';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';
import LogoPickerField from './LogoPickerField';

/** Step 1: name, description, logo, registration number and type. */
const BasicInfoStep: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { formData, setFormData, handleInputChange } = form;
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-3">
        <SoftIcon name="building" className="w-10 h-10 flex-shrink-0" />
        {t('create.sections.basicInfo', 'Basic Information')}
      </h2>

      <div className="space-y-6">
        <div>
          <label htmlFor="name" className={labelClasses}>
            {t('create.fields.agencyName', 'Agency Name')} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            placeholder={t('create.placeholders.agencyName', 'e.g., Premier Real Estate Agency')}
            className={inputClasses}
            required
          />
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.agencyName', 'Choose a professional name that represents your brand')}
          </p>
        </div>

        <div>
          <label htmlFor="description" className={labelClasses}>
            {t('create.fields.description', 'Description')}
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder={t('create.placeholders.description', 'Tell potential clients about your agency, your expertise, and what makes you unique...')}
            rows={4}
            className={inputClasses}
          />
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.description', 'A compelling description helps clients understand your value')}
          </p>
        </div>

        <LogoPickerField form={form} />

        {/* Registration Number */}
        <div>
          <label htmlFor="registrationNumber" className={labelClasses}>
            {t('create.fields.registrationNumber', 'Business Registration / Tax ID')}
          </label>
          <input
            type="text"
            id="registrationNumber"
            name="registrationNumber"
            value={formData.registrationNumber}
            onChange={handleInputChange}
            placeholder={t('create.placeholders.registrationNumber', 'e.g., PIB 123456789, OIB 12345678901')}
            className={inputClasses}
          />
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.registrationNumber', 'Your official business registration or tax identification number')}
          </p>
        </div>

        <div>
          <label htmlFor="type" className={labelClasses}>
            {t('create.fields.agencyType', 'Agency Type')}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {AGENCY_TYPES.map((agencyType) => (
              <button
                key={agencyType.value}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, type: agencyType.value }))}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-medium transition-all ${
                  formData.type === agencyType.value
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:border-amber-300'
                }`}
              >
                <SoftIcon name={agencyType.icon} className="w-5 h-5 flex-shrink-0" />
                {t(`create.agencyTypes.${agencyType.value}`, agencyType.label)}
              </button>
            ))}
          </div>
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.agencyType', 'Select the type that best describes your agency')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default BasicInfoStep;
