import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { ListingFields } from '../../hooks/useListingFields';
import { FIELD_LABEL, PLAIN_INPUT, SECTION_CARD, SECTION_TITLE } from './formStyles';

/** Year established and licence number. */
const DetailsSection: React.FC<{ fields: ListingFields; idPrefix: string }> = ({ fields, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <Animated variant="fadeInUp" delay={220}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.businessDetails', 'Business Details')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${idPrefix}yearEstablished`} className={FIELD_LABEL}>
              {t('form.fields.yearEstablished', 'Year Established')}
            </label>
            <input
              id={`${idPrefix}yearEstablished`}
              type="number"
              min={1900}
              max={new Date().getFullYear()}
              value={fields.formData.yearEstablished || ''}
              onChange={e => fields.setYearEstablished(e.target.value)}
              className={PLAIN_INPUT}
              placeholder={t('form.placeholders.yearEstablished', 'e.g. 2015')}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}licenseNumber`} className={FIELD_LABEL}>
              {t('form.fields.licenseNumber', 'License / Certification #')}
            </label>
            <input
              id={`${idPrefix}licenseNumber`}
              name="licenseNumber"
              type="text"
              value={fields.formData.licenseNumber}
              onChange={fields.handleChange}
              maxLength={100}
              className={PLAIN_INPUT}
              placeholder={t('form.placeholders.licenseNumber', 'e.g. LIC-2024-1234')}
            />
          </div>
        </div>
      </div>
    </Animated>
  );
};

export default DetailsSection;
