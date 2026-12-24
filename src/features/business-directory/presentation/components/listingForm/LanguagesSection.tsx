import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BALKAN_LANGUAGES } from '@/src/shared/types/businessListing.types';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { ListingFields } from '../../hooks/useListingFields';
import { ADD_BUTTON, SECTION_CARD, SECTION_TITLE } from './formStyles';

/** The languages spoken, picked from a list. */
const LanguagesSection: React.FC<{ fields: ListingFields }> = ({ fields }) => {
  const { t } = useTranslation('businessDirectory');
  const [input, setInput] = useState('');
  const languages = fields.formData.languages;
  const add = () => { if (fields.addToList('languages', input)) setInput(''); };
  return (
    <Animated variant="fadeInUp" delay={210}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.languages', 'Languages Spoken')}</h2>
        <div className="flex gap-2">
          <select
            value={input}
            onChange={e => setInput(e.target.value)}
            className="flex-1 px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors bg-white"
          >
            <option value="">{t('form.placeholders.selectLanguage', 'Select a language')}</option>
            {BALKAN_LANGUAGES.filter(l => !languages?.includes(l)).map(lang => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
          <button type="button" onClick={add} className={ADD_BUTTON}>{t('form.addLanguage', 'Add')}</button>
        </div>
        {languages && languages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {languages.map(lang => (
              <span key={lang} className="inline-flex items-center gap-1 px-3 py-1 bg-violet-50 text-violet-700 rounded-lg text-sm font-medium border border-violet-100">
                {lang}
                <button type="button" onClick={() => fields.removeFromList('languages', lang)} className="hover:text-red-500 transition-colors">&times;</button>
              </span>
            ))}
          </div>
        )}
      </div>
    </Animated>
  );
};

export default LanguagesSection;
