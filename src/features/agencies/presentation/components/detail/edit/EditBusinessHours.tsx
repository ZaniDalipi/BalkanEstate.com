import React from 'react';
import { WEEKDAYS } from '../../../../domain/agencyEditForm';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { Field, SectionTitle, type EditSectionProps } from './editFields';

/** Opening hours, one free-text field per weekday. */
const EditBusinessHours: React.FC<EditSectionProps> = ({ form, setForm }) => {
  const t = useAgencyT();
  return (
    <div className="space-y-4">
      <SectionTitle dot="bg-amber-500">{t('agencyDetails:editModal.businessHours')}</SectionTitle>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {WEEKDAYS.map(day => (
          <Field key={day} label={day.slice(0, 3)} className="text-xs font-medium text-slate-600 mb-1.5 capitalize">
            <input
              type="text"
              value={form.businessHours[day]}
              onChange={e => { const hours = e.target.value; setForm(prev => ({ ...prev, businessHours: { ...prev.businessHours, [day]: hours } })); }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors text-xs"
              placeholder={t('agencies:ui.agencyDetailPage.n9am6pm', '9AM - 6PM')}
            />
          </Field>
        ))}
      </div>
    </div>
  );
};

export default EditBusinessHours;
