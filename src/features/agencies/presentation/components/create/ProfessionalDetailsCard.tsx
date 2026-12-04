import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { SPECIALIZATION_OPTIONS, BALKAN_LANGUAGES } from './createOptions';
import { inputClasses, labelClasses } from './createFormStyles';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';

/** Step 4: licence, years, languages, specializations and service areas. */
const ProfessionalDetailsCard: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { formData, handleInputChange, handleLanguageToggle, handleSpecializationToggle } = form;
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-3">
        <SoftIcon name="users" className="w-10 h-10 flex-shrink-0" />
        {t('create.sections.professional', 'Professional Details')}
      </h2>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="licenseNumber" className={labelClasses}>
              {t('create.fields.license', 'Agent License Number')}
            </label>
            <input
              type="text"
              id="licenseNumber"
              name="licenseNumber"
              value={formData.licenseNumber}
              onChange={handleInputChange}
              placeholder={t('create.placeholders.license', 'e.g., RE-123456')}
              className={inputClasses}
            />
          </div>

          <div>
            <label htmlFor="yearsInBusiness" className={labelClasses}>
              {t('create.fields.yearsInBusiness', 'Years in Business')}
            </label>
            <input
              type="number"
              id="yearsInBusiness"
              name="yearsInBusiness"
              value={formData.yearsInBusiness}
              onChange={handleInputChange}
              placeholder="5"
              min="0"
              max="100"
              className={inputClasses}
            />
          </div>
        </div>

        <div>
          <label className={labelClasses}>
            {t('create.fields.languages', 'Languages Spoken')}
          </label>
          <div className="flex flex-wrap gap-2">
            {BALKAN_LANGUAGES.map((language) => (
              <button
                key={language}
                type="button"
                onClick={() => handleLanguageToggle(language)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                  formData.languages.includes(language)
                    ? 'bg-purple-500 text-white border-purple-500'
                    : 'bg-white text-neutral-600 border-neutral-300 hover:border-purple-400'
                }`}
              >
                {language}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelClasses}>
            {t('create.fields.specializations', 'Specializations')}
          </label>
          <div className="flex flex-wrap gap-2">
            {SPECIALIZATION_OPTIONS.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => handleSpecializationToggle(spec)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                  formData.specializations.includes(spec)
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white text-neutral-600 border-neutral-300 hover:border-amber-400'
                }`}
              >
                {t(`create.specializations.${spec.replace(/\s+/g, '_').toLowerCase()}`, spec)}
              </button>
            ))}
          </div>
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.specializations', 'Select all areas your agency specializes in')}
          </p>
        </div>

        <div>
          <label htmlFor="serviceAreas" className={labelClasses}>
            {t('create.fields.serviceAreas', 'Service Areas / Regions')}
          </label>
          <input
            type="text"
            id="serviceAreas"
            name="serviceAreas"
            value={formData.serviceAreas}
            onChange={handleInputChange}
            placeholder={t('create.placeholders.serviceAreas', 'e.g., Belgrade, Novi Sad, Nis (comma-separated)')}
            className={inputClasses}
          />
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.serviceAreas', 'List the cities or regions where your agency operates')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalDetailsCard;
