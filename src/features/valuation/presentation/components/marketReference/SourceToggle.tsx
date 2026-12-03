import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MarketSource } from '../../../domain/marketReference';

interface SourceToggleProps {
  source: MarketSource;
  onChange: (source: MarketSource) => void;
}

/** Switch between official statistics and our own listings. */
const SourceToggle: React.FC<SourceToggleProps> = ({ source, onChange }) => {
  const { t } = useTranslation(['valuation', 'common']);
  const option = (value: MarketSource, label: string) => (
    <button
      type="button"
      onClick={() => onChange(value)}
      aria-pressed={source === value}
      className={`px-3 py-1.5 rounded-full transition-all ${source === value ? 'bg-white shadow-sm text-primary' : 'text-neutral-500 hover:text-neutral-700'}`}
    >
      {label}
    </button>
  );
  return (
    <div className="inline-flex items-center gap-0.5 bg-neutral-100 p-1 rounded-full text-xs font-semibold">
      {option('official', t('valuation:marketReference.official', 'Official statistics'))}
      {option('listings', t('valuation:marketReference.listings', 'BalkanEstate listings'))}
    </div>
  );
};

export default SourceToggle;
