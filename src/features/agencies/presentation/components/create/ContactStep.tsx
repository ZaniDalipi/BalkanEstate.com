import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { inputClasses, labelClasses } from './createFormStyles';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';

/** Step 3: e-mail, phone, website and social profiles. */
const ContactStep: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { formData, setFormData, handleInputChange } = form;
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-3">
        <SoftIcon name="phone" className="w-10 h-10 flex-shrink-0" />
        {t('create.sections.contact', 'Contact Information')}
      </h2>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="email" className={labelClasses}>
              {t('create.fields.email', 'Email')} <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder={t('create.placeholders.email', 'contact@agency.com')}
              className={inputClasses}
              required
            />
          </div>

          <div>
            <label htmlFor="phone" className={labelClasses}>
              {t('create.fields.phone', 'Phone Number')}
            </label>
            <PhoneInput
              value={formData.phone}
              onChange={fullPhone => setFormData(prev => ({ ...prev, phone: fullPhone }))}
            />
          </div>
        </div>

        <div>
          <label htmlFor="website" className={labelClasses}>
            {t('create.fields.website', 'Website URL')}
          </label>
          <input
            type="url"
            id="website"
            name="website"
            value={formData.website}
            onChange={handleInputChange}
            placeholder={t('create.placeholders.website', 'https://yourwebsite.com')}
            className={inputClasses}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label htmlFor="facebookUrl" className={labelClasses}>Facebook</label>
            <input
              type="url"
              id="facebookUrl"
              name="facebookUrl"
              value={formData.facebookUrl}
              onChange={handleInputChange}
              placeholder={t('agencies:ui.createAgencyPage.facebookComYourpage', 'facebook.com/yourpage')}
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="instagramUrl" className={labelClasses}>Instagram</label>
            <input
              type="url"
              id="instagramUrl"
              name="instagramUrl"
              value={formData.instagramUrl}
              onChange={handleInputChange}
              placeholder={t('agencies:ui.createAgencyPage.instagramComYourpage', 'instagram.com/yourpage')}
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="linkedinUrl" className={labelClasses}>LinkedIn</label>
            <input
              type="url"
              id="linkedinUrl"
              name="linkedinUrl"
              value={formData.linkedinUrl}
              onChange={handleInputChange}
              placeholder={t('agencies:ui.createAgencyPage.linkedinComCompany', 'linkedin.com/company/...')}
              className={inputClasses}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactStep;
