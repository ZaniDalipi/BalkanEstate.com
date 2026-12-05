import React from 'react';
import { useTranslation } from 'react-i18next';
import { BALKAN_LANGUAGES } from '../../../domain/accountConstants';

/** The languages an agent speaks, as toggles. */
const LanguagesPicker: React.FC<{ languages: string[]; onToggle: (language: string) => void }> = ({ languages, onToggle }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className="space-y-3">
      <p className="block text-sm font-medium text-neutral-700">{t('agent.languagesSpoken')}</p>
      <div className="flex flex-wrap gap-2">
        {BALKAN_LANGUAGES.map((language) => {
          const on = languages.includes(language);
          return (
            <button
              key={language}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(language)}
              className={`px-3 py-1.5 text-sm rounded-xl border transition-all backdrop-blur-sm ${
                on ? 'bg-primary/80 text-white border-primary/30 shadow-md shadow-primary/20'
                  : 'bg-white/40 text-neutral-600 border-white/50 hover:border-primary/30 hover:bg-white/60'}`}
            >
              {language}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguagesPicker;
