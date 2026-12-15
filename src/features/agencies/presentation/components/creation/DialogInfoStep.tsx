import React from 'react';
import { useTranslation } from 'react-i18next';
import { Required, FieldError } from './DialogFieldParts';
import DialogLogoField from './DialogLogoField';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import { dialogInputClass, DIALOG_LABEL as labelCls } from './dialogStyles';

/** Step 1: the agency name, description, logo and registration number. */
const DialogInfoStep: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { formData, set, isCreating, fieldErrors } = dialog;
  const inputCls = (field: string) => dialogInputClass(fieldErrors, field);

  return (
    <div className="space-y-5">
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.agencyName', 'Agency Name')} <Required /></label>
        <input
          type="text"
          value={formData.name}
          onChange={e => set('name', e.target.value)}
          placeholder={t('agents:agencyCreation.placeholders.agencyName', 'e.g., Premier Real Estate Agency')}
          className={inputCls('name')}
          disabled={isCreating}
          autoFocus
        />
        <FieldError field="name" fieldErrors={fieldErrors} />
        <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.agencyName', 'Choose a professional name that represents your brand')}</p>
      </div>
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.description', 'Description')}</label>
        <textarea
          value={formData.description}
          onChange={e => set('description', e.target.value)}
          placeholder={t('agents:agencyCreation.placeholders.description', 'Tell potential clients about your agency, your expertise, and what makes you unique...')}
          rows={4}
          className={`${inputCls('description')} resize-none`}
          disabled={isCreating}
        />
        <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.description', 'A compelling description helps clients understand your value')}</p>
      </div>

      <DialogLogoField dialog={dialog} />

      {/* Registration Number */}
      <div>
        <label className={labelCls}>{t('agents:agencyCreation.fields.registrationNumber', 'Business Registration / Tax ID')}</label>
        <input
          type="text"
          value={formData.registrationNumber}
          onChange={e => set('registrationNumber', e.target.value)}
          placeholder={t('agents:agencyCreation.placeholders.registrationNumber', 'e.g., PIB 123456789, OIB 12345678901')}
          className={inputCls('registrationNumber')}
          disabled={isCreating}
        />
        <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.registrationNumber', 'Your official business registration or tax identification number')}</p>
      </div>
    </div>
  );
};

export default DialogInfoStep;
