import React from 'react';
import { useTranslation } from 'react-i18next';
import { choiceClass } from './quickFilterStyles';

interface BedsBathsQuickPanelProps {
  beds: number | null;
  baths: number | null;
  livingRooms: number | null;
  kitchens: number | null;
  onChange: (patch: { beds?: number | null; baths?: number | null; livingRooms?: number | null; minKitchens?: number | null }) => void;
}

const COUNTS = [1, 2, 3, 4] as const;
const FEW = [1, 2, 3] as const;

/** Minimum bedrooms, bathrooms, living rooms and kitchens; a choice applies at once, like the list's own filter. */
const BedsBathsQuickPanel: React.FC<BedsBathsQuickPanelProps> = ({ beds, baths, livingRooms, kitchens, onChange }) => {
  const { t } = useTranslation('search');

  const row = (title: string, value: number | null, set: (n: number | null) => void, counts: readonly number[] = COUNTS) => (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-neutral-800">{title}</legend>
      <div className={`grid gap-1.5 ${counts.length === 4 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        <button type="button" aria-pressed={value === null} onClick={() => set(null)} className={choiceClass(value === null)}>
          {t('options.any', 'Any')}
        </button>
        {counts.map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => set(value === n ? null : n)} className={choiceClass(value === n)}>
            {n}+
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="space-y-4">
      {row(t('filters.bedrooms', 'Bedrooms'), beds, (n) => onChange({ beds: n }))}
      {row(t('filters.bathrooms', 'Bathrooms'), baths, (n) => onChange({ baths: n }))}
      {row(t('filters.livingRooms', 'Living Rooms'), livingRooms, (n) => onChange({ livingRooms: n }), FEW)}
      {row(t('filters.kitchens', 'Kitchens'), kitchens, (n) => onChange({ minKitchens: n }), FEW)}
    </div>
  );
};

export default BedsBathsQuickPanel;
