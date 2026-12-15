import React from 'react';
import { useTranslation } from 'react-i18next';
import { Required, FieldError } from './DialogFieldParts';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import { dialogInputClass, DIALOG_LABEL as labelCls } from './dialogStyles';

/** Step 3: e-mail, phone and website. */
const DialogContactStep: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { formData, set, isCreating, fieldErrors } = dialog;
  const inputCls = (field: string) => dialogInputClass(fieldErrors, field);

  return (
    <div className="space-y-5">
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.email', 'Email Address')} <Required /></label>
        <input
          type="email"
          value={formData.email}
          onChange={e => set('email', e.target.value)}
          placeholder={t('common:ui.agencyCreationModal.contactAgencyCom', 'contact@agency.com')}
          className={inputCls('email')}
          disabled={isCreating}
        />
        <FieldError field="email" fieldErrors={fieldErrors} />
        <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.email', 'Primary contact email for inquiries')}</p>
      </div>
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.phone', 'Phone Number')} <Required /></label>
        <PhoneInput
          value={formData.phone}
          onChange={fullPhone => set('phone', fullPhone)}
          error={fieldErrors.phone}
          disabled={isCreating}
          required
        />
        <FieldError field="phone" fieldErrors={fieldErrors} />
      </div>
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.website', 'Website URL')}</label>
        <input
          type="url"
          value={formData.website}
          onChange={e => set('website', e.target.value)}
          placeholder="https://yourwebsite.com"
          className={inputCls('website')}
          disabled={isCreating}
        />
        <FieldError field="website" fieldErrors={fieldErrors} />
        <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.website', 'Optional: Your agency\'s website')}</p>
      </div>
    </div>
  );
};

export default DialogContactStep;
