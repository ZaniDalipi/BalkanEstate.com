import React from 'react';
import { useTranslation } from 'react-i18next';
import { DIALOG_DAYS as DAYS } from '../../../domain/agencyDialogForm';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import { dialogInputClass, DIALOG_LABEL as labelCls } from './dialogStyles';

/** Step 5: social links and business hours (both optional). */
const DialogOnlineStep: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { formData, set, isCreating, setHours, fieldErrors } = dialog;
  const inputCls = (field: string) => dialogInputClass(fieldErrors, field);

  return (
    <div className="space-y-6">
      {/* Social Links */}
      <div>
        <h3 className="text-sm font-bold text-gray-800 mb-3">{t('agents:agencyCreation.fields.socialMedia', 'Social Media')} <span className="text-gray-400 font-normal">{t('agents:agencyCreation.fields.optional', '(optional)')}</span></h3>
        <div className="space-y-4">
          {([
            { field: 'facebookUrl', label: 'Facebook', placeholder: 'https://facebook.com/yourpage' },
            { field: 'instagramUrl', label: 'Instagram', placeholder: 'https://instagram.com/yourpage' },
            { field: 'linkedinUrl', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/...' },
          ] as const).map(({ field, label, placeholder }) => (
            <div key={field}>
              <label className={labelCls}>{label}</label>
              <input
                type="url"
                value={formData[field]}
                onChange={e => set(field, e.target.value)}
                placeholder={placeholder}
                className={inputCls(field)}
                disabled={isCreating}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Business Hours */}
      <div>
        <h3 className="text-sm font-bold text-gray-800 mb-3">{t('agents:agencyCreation.fields.businessHours', 'Business Hours')} <span className="text-gray-400 font-normal">{t('agents:agencyCreation.fields.optional', '(optional)')}</span></h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DAYS.map(day => (
            <div key={day}>
              <label className={labelCls}>{day.charAt(0).toUpperCase() + day.slice(1)}</label>
              <input
                type="text"
                value={formData.businessHours[day]}
                onChange={e => setHours(day, e.target.value)}
                placeholder={t('common:ui.agencyCreationModal.n900Am500', '9:00 AM - 5:00 PM')}
                className={inputCls(day)}
                disabled={isCreating}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DialogOnlineStep;
