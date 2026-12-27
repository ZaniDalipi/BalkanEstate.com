import React from 'react';
import { useTranslation } from 'react-i18next';
import LabelledControl from '@/src/shared/components/forms/LabelledControl';
import DatePickerField from '@/src/shared/components/forms/calendar/DatePickerField';
import { bookableDays, CONSULTATION_TOPICS, MAX_NOTES, timesOn, type ConsultationField, type ConsultationForm } from '../../../domain/consultation';

interface Props {
  form: ConsultationForm;
  errors: Partial<Record<ConsultationField, string>>;
  onChange: (next: Partial<ConsultationForm>) => void;
  disabled: boolean;
}

/** When, about what, and anything the agent should know beforehand. */
const ConsultationFields: React.FC<Props> = ({ form, errors, onChange, disabled }) => {
  const { t } = useTranslation(['agents']);
  const now = new Date();
  const topics: Record<(typeof CONSULTATION_TOPICS)[number], string> = {
    buying: t('profilePage.consultationModal.buyingProperty', 'Buying a Property'),
    selling: t('profilePage.consultationModal.sellingProperty', 'Selling a Property'),
    investing: t('profilePage.consultationModal.realEstateInvestment', 'Real Estate Investment'),
    market: t('profilePage.consultationModal.marketAnalysis', 'Market Analysis'),
    other: t('profilePage.consultationModal.other', 'Other'),
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
        {/* Side by side, the open calendar goes under both fields */}
        <DatePickerField label={t('profilePage.consultationModal.preferredDate', 'Preferred Date *')} error={errors.date} disabled={disabled}
          value={form.date} onChange={(date) => onChange({ date })} {...bookableDays(now)} calendarClassName="min-[480px]:order-last min-[480px]:col-span-2" />
        <LabelledControl label={t('profilePage.consultationModal.preferredTime', 'Preferred Time *')} error={errors.time}>
          {(control) => (
            <select {...control} required disabled={disabled} value={form.time} onChange={(e) => onChange({ time: e.target.value })}>
              <option value="">{t('profilePage.consultationModal.selectTime', 'Select time')}</option>
              {timesOn(form.date, now).map((time) => <option key={time} value={time}>{time}</option>)}
            </select>
          )}
        </LabelledControl>
      </div>
      <LabelledControl label={t('profilePage.consultationModal.topic', 'Topic *')} error={errors.topic}>
        {(control) => (
          <select {...control} required disabled={disabled} value={form.topic} onChange={(e) => onChange({ topic: e.target.value })}>
            <option value="">{t('profilePage.consultationModal.selectTopic', 'Select topic')}</option>
            {CONSULTATION_TOPICS.map((topic) => <option key={topic} value={topic}>{topics[topic]}</option>)}
          </select>
        )}
      </LabelledControl>
      <LabelledControl label={t('profilePage.consultationModal.additionalNotes', 'Additional Notes')} error={errors.notes}
        aside={<span className="text-xs tabular-nums text-neutral-500">{form.notes.length}/{MAX_NOTES}</span>}>
        {(control) => <textarea {...control} rows={3} maxLength={MAX_NOTES} disabled={disabled} value={form.notes} onChange={(e) => onChange({ notes: e.target.value })}
          placeholder={t('profilePage.consultationModal.whatToDiscuss', 'What would you like to discuss?')} />}
      </LabelledControl>
    </>
  );
};

export default ConsultationFields;
