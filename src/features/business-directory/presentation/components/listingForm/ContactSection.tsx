import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { BusinessListingFormState } from '../../hooks/useBusinessListingForm';
import { FIELD_LABEL, PLAIN_INPUT, SECTION_CARD, SECTION_TITLE } from './formStyles';

/** Phone (required), email, website, WhatsApp and Viber. */
const ContactSection: React.FC<{ form: BusinessListingFormState; idPrefix: string }> = ({ form, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  const { fields, fieldError } = form;
  return (
    <Animated variant="fadeInUp" delay={100}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.contact')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={FIELD_LABEL}>
              {t('form.fields.phone')} <span className="text-red-500">*</span>
            </label>
            <PhoneInput
              value={fields.contactPhone}
              onChange={fields.setContactPhone}
              required
              error={fieldError === 'contactPhone' ? t('form.errors.phoneRequired') : undefined}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}contactEmail`} className={FIELD_LABEL}>{t('form.fields.email')}</label>
            <input
              id={`${idPrefix}contactEmail`}
              name="contactEmail"
              type="email"
              value={fields.formData.contactEmail}
              onChange={fields.handleChange}
              maxLength={100}
              className={PLAIN_INPUT}
              placeholder={t('form.placeholders.email')}
            />
          </div>
        </div>
        <div>
          <label htmlFor={`${idPrefix}website`} className={FIELD_LABEL}>{t('form.fields.website')}</label>
          <input
            id={`${idPrefix}website`}
            name="website"
            type="url"
            value={fields.formData.website}
            onChange={fields.handleChange}
            maxLength={200}
            className={PLAIN_INPUT}
            placeholder={t('form.placeholders.website')}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={FIELD_LABEL}>{t('form.fields.whatsapp', 'WhatsApp')}</label>
            <PhoneInput value={fields.whatsappPhone} onChange={fields.setWhatsappPhone} />
          </div>
          <div>
            <label className={FIELD_LABEL}>{t('form.fields.viber', 'Viber')}</label>
            <PhoneInput value={fields.viberPhone} onChange={fields.setViberPhone} />
          </div>
        </div>
      </div>
    </Animated>
  );
};

export default ContactSection;
