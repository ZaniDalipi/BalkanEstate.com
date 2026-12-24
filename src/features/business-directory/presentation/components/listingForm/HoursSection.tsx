import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { BusinessListingFormState } from '../../hooks/useBusinessListingForm';
import { LISTING_FORM_DAYS } from '../../../domain/listingForm';
import { SECTION_CARD } from './formStyles';

/** Opening hours per day, folded away until asked for. */
const HoursSection: React.FC<{ form: BusinessListingFormState; idPrefix: string }> = ({ form, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  const { fields, showHours, setShowHours } = form;
  return (
    <Animated variant="fadeInUp" delay={250}>
      <div className={SECTION_CARD}>
        <button
          type="button"
          onClick={() => setShowHours(!showHours)}
          className="flex items-center justify-between w-full text-lg font-semibold text-neutral-900"
        >
          {t('form.sections.hours')}
          <svg
            className={`w-5 h-5 text-neutral-400 transition-transform duration-200 ${showHours ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
        {showHours && (
          <div className="mt-4 space-y-3">
            {LISTING_FORM_DAYS.map(day => (
              <div key={day} className="flex items-center gap-3">
                <label htmlFor={`${idPrefix}hours-${day}`} className="w-24 text-sm font-medium text-neutral-700 capitalize">
                  {t(`days.${day}`)}
                </label>
                <input
                  id={`${idPrefix}hours-${day}`}
                  type="text"
                  value={fields.formData.businessHours?.[day] || ''}
                  onChange={e => fields.handleHoursChange(day, e.target.value)}
                  className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors text-sm"
                  placeholder={t('form.placeholders.hours')}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </Animated>
  );
};

export default HoursSection;
