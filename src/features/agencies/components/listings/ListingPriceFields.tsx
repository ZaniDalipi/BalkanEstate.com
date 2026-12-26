import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import { isPriceRangeReversed, type ListingChoice } from '../../domain/agencyListings';
import { LISTING_FIELD } from './fieldStyle';

interface PriceFieldProps {
  label: string;
  value: number | null;
  invalid: boolean;
  onChange: (value: number | null) => void;
}

const MAX_DIGITS = 10;

const PriceField: React.FC<PriceFieldProps> = ({ label, value, invalid, onChange }) => {
  const box = useSearchBox(value === null ? '' : String(value), (text) => onChange(text ? Number(text) : null));
  return (
    <input
      inputMode="numeric"
      autoComplete="off"
      value={box.text}
      onChange={(event) => box.type(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITS))}
      onBlur={() => box.submit()}
      onKeyDown={(event) => { if (event.key === 'Enter') box.submit(); }}
      placeholder={`${label} (€)`}
      aria-label={label}
      aria-invalid={invalid}
      className={`${LISTING_FIELD} ${invalid ? 'border-red-400' : ''}`}
    />
  );
};

interface ListingPriceFieldsProps {
  choice: ListingChoice;
  onChange: (change: Partial<Pick<ListingChoice, 'minPrice' | 'maxPrice'>>) => void;
}

/** Lowest and highest price, applied a moment after typing stops. */
const ListingPriceFields: React.FC<ListingPriceFieldsProps> = ({ choice, onChange }) => {
  const { t } = useTranslation(['search', 'developments']);
  const invalid = isPriceRangeReversed(choice);
  return (
    <div className="col-span-2">
      <div className="grid grid-cols-2 gap-3">
        <PriceField label={t('search:filters.minPrice', 'Min Price')} value={choice.minPrice} invalid={invalid} onChange={(minPrice) => onChange({ minPrice })} />
        <PriceField label={t('search:filters.maxPrice', 'Max Price')} value={choice.maxPrice} invalid={invalid} onChange={(maxPrice) => onChange({ maxPrice })} />
      </div>
      {invalid && <p role="alert" className="mt-1.5 text-xs text-red-700">{t('developments:follow.errPrice', 'Min price cannot exceed max.')}</p>}
    </div>
  );
};

export default ListingPriceFields;
