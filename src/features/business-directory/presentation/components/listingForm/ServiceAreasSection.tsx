import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { ListingFields } from '../../hooks/useListingFields';
import { ADD_BUTTON, SECTION_CARD, SECTION_TITLE } from './formStyles';

/** Cities or regions served, typed one at a time (Enter adds). */
const ServiceAreasSection: React.FC<{ fields: ListingFields }> = ({ fields }) => {
  const { t } = useTranslation('businessDirectory');
  const [input, setInput] = useState('');
  const areas = fields.formData.serviceAreas;
  const add = () => { if (fields.addToList('serviceAreas', input)) setInput(''); };
  return (
    <Animated variant="fadeInUp" delay={230}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.serviceAreas', 'Service Areas')}</h2>
        <p className="text-sm text-neutral-500">{t('form.serviceAreasHint', 'Cities or regions where you provide services')}</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            maxLength={100}
            className="flex-1 px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            placeholder={t('form.placeholders.serviceArea', 'e.g. Pristina, Prizren...')}
          />
          <button type="button" onClick={add} className={ADD_BUTTON}>{t('form.addServiceArea', 'Add')}</button>
        </div>
        {areas && areas.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {areas.map(area => (
              <span key={area} className="inline-flex items-center gap-1 px-3 py-1 bg-orange-50 text-orange-700 rounded-lg text-sm font-medium border border-orange-100">
                {area}
                <button type="button" onClick={() => fields.removeFromList('serviceAreas', area)} className="hover:text-red-500 transition-colors">&times;</button>
              </span>
            ))}
          </div>
        )}
      </div>
    </Animated>
  );
};

export default ServiceAreasSection;
