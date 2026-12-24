import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { BusinessListingFormState } from '../../hooks/useBusinessListingForm';
import CategoryPicker from './CategoryPicker';
import ServicesField from './ServicesField';
import { FIELD_LABEL, SECTION_CARD, SECTION_TITLE, inputClasses } from './formStyles';

/** Name, category, description and services. */
const BasicInfoSection: React.FC<{ form: BusinessListingFormState; idPrefix: string }> = ({ form, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  const { fields, fieldError, fieldRefs } = form;
  const isIndividual = fields.listingType === 'individual';
  return (
    <Animated variant="fadeInUp" delay={50}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.basicInfo')}</h2>
        <div>
          <label htmlFor={`${idPrefix}name`} className={FIELD_LABEL}>
            {isIndividual ? t('form.fields.fullName') : t('form.fields.name')} <span className="text-red-500">*</span>
          </label>
          <input
            ref={fieldRefs.name}
            id={`${idPrefix}name`}
            name="name"
            type="text"
            value={fields.formData.name}
            onChange={fields.handleChange}
            maxLength={100}
            className={inputClasses(fieldError, 'name')}
            placeholder={isIndividual ? t('form.placeholders.fullName') : t('form.placeholders.name')}
          />
        </div>
        <CategoryPicker
          category={fields.formData.category}
          customCategory={fields.formData.customCategory || ''}
          onPick={fields.setCategory}
          onChange={fields.handleChange}
          fieldError={fieldError}
          gridRef={fieldRefs.category}
          idPrefix={idPrefix}
        />
        <div>
          <label htmlFor={`${idPrefix}description`} className={FIELD_LABEL}>{t('form.fields.description')}</label>
          <textarea
            id={`${idPrefix}description`}
            name="description"
            value={fields.formData.description}
            onChange={fields.handleChange}
            rows={4}
            maxLength={2000}
            className="w-full px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors resize-none"
            placeholder={t('form.placeholders.description')}
          />
        </div>
        <ServicesField
          services={fields.formData.services}
          onAdd={service => fields.addToList('services', service)}
          onRemove={service => fields.removeFromList('services', service)}
        />
      </div>
    </Animated>
  );
};

export default BasicInfoSection;
