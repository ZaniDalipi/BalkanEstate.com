import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import SectionTitle from './SectionTitle';
import { addKeywords } from '../../../../domain/quickFilters/keywords';

interface KeywordsFieldProps {
  keywords: string[];
  onChange: (keywords: string[]) => void;
}

/**
 * Words a listing must mention (fireplace, sea view, gym), matched in its
 * amenities, features and title. Enter or a comma adds what was typed.
 */
const KeywordsField: React.FC<KeywordsFieldProps> = ({ keywords, onChange }) => {
  const { t } = useTranslation('search');
  const [draft, setDraft] = useState('');

  const commit = () => {
    const next = addKeywords(keywords, draft);
    if (next !== keywords) onChange(next);
    setDraft('');
  };

  return (
    <section>
      <SectionTitle>{t('mapQuickFilters.keywords', 'Keywords')}</SectionTitle>
      <input
        value={draft}
        aria-label={t('mapQuickFilters.keywords', 'Keywords')}
        placeholder={t('mapQuickFilters.keywordsPlaceholder', 'Fireplace, sea view, gym…')}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); } }}
        className="block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
      />
      {keywords.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {keywords.map((word) => (
            <li key={word} className="flex items-center gap-1 rounded-full bg-primary/10 py-1 pl-3 pr-1 text-xs font-semibold text-primary">
              {word}
              <button
                type="button"
                aria-label={t('mapQuickFilters.removeKeyword', { keyword: word, defaultValue: 'Remove {{keyword}}' })}
                onClick={() => onChange(keywords.filter((k) => k !== word))}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-primary/15"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default KeywordsField;
