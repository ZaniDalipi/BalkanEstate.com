import React from 'react';
import { useTranslation } from 'react-i18next';
import { choiceClass } from './quickFilterStyles';

interface BedsBathsQuickPanelProps {
  beds: number | null;
  baths: number | null;
  onBedsChange: (beds: number | null) => void;
  onBathsChange: (baths: number | null) => void;
}

const COUNTS = [1, 2, 3, 4] as const;

/** Minimum bedrooms and bathrooms; a choice applies at once, like the list's own filter. */
const BedsBathsQuickPanel: React.FC<BedsBathsQuickPanelProps> = ({ beds, baths, onBedsChange, onBathsChange }) => {
  const { t } = useTranslation('search');

  const row = (title: string, value: number | null, onChange: (n: number | null) => void) => (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-neutral-800">{title}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={choiceClass(value === null)}>
          {t('options.any', 'Any')}
        </button>
        {COUNTS.map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)} className={choiceClass(value === n)}>
            {n}+
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="space-y-4">
      {row(t('filters.bedrooms', 'Bedrooms'), beds, onBedsChange)}
      {row(t('filters.bathrooms', 'Bathrooms'), baths, onBathsChange)}
    </div>
  );
};

export default BedsBathsQuickPanel;
