import React from 'react';
import { useTranslation } from 'react-i18next';
import type { VillaFilterControls } from '../../hooks/filters/useVillaFilterControls';
import { FULL_INPUT, FULL_LABEL } from './filterStyles';

/** Phone sheet: price per night, with the reason shown when the range is impossible. */
const VillaPriceRange: React.FC<{ c: VillaFilterControls }> = ({ c }) => {
  const { t } = useTranslation(['villas']);
  const fields = [
    { key: 'minPrice' as const, placeholder: '500', label: t('villas:filters.minRentPerNight', 'Min price per night') },
    { key: 'maxPrice' as const, placeholder: t('villas:filters.noLimit', 'No limit'), label: t('villas:filters.maxRentPerNight', 'Max price per night') },
  ];
  return (
    <div>
      <label className={FULL_LABEL}>{t('villas:filters.pricePerNight', 'Price / Night')}</label>
      <div className="grid grid-cols-2 gap-3">
        {fields.map(({ key, placeholder, label }) => (
          <div key={key} className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">{c.currencySymbol}</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              placeholder={placeholder}
              value={c.filters[key] ?? ''}
              onChange={(e) => c.setPrice(key, e.target.value)}
              aria-invalid={c.priceInvalid}
              className={`${FULL_INPUT} pl-6${c.priceRing}`}
              aria-label={label}
            />
          </div>
        ))}
      </div>
      {c.priceInvalid && (
        <p className="mt-1.5 text-[11px] text-red-500" role="alert">
          {t('villas:filters.priceRangeInvalid', 'Minimum price is higher than the maximum.')}
        </p>
      )}
    </div>
  );
};

export default VillaPriceRange;
