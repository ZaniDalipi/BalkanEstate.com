import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { inputClasses, labelClasses } from './createFormStyles';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';

/** Step 4: opening hours for each day. */
const BusinessHoursCard: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { formData, handleBusinessHoursChange } = form;
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
      <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-3">
        <SoftIcon name="clock" className="w-10 h-10 flex-shrink-0" />
        {t('create.sections.businessHours', 'Business Hours')}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(formData.businessHours).map(([day, hours]) => (
          <div key={day}>
            <label htmlFor={day} className={labelClasses}>
              {t(`create.days.${day}`, day.charAt(0).toUpperCase() + day.slice(1))}
            </label>
            <input
              type="text"
              id={day}
              value={hours}
              onChange={(e) => handleBusinessHoursChange(day, e.target.value)}
              placeholder={t('agencies:ui.createAgencyPage.n900Am500', '9:00 AM - 5:00 PM')}
              className={inputClasses}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default BusinessHoursCard;
