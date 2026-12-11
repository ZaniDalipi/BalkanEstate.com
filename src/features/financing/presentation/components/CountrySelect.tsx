import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { FINANCING_COUNTRIES, type FinancingCountry } from '../../domain/countries';
import { COUNTRY_NAMES } from './countryNames';

/** Which market the buyer is looking at. It never changes the currency. */
const CountrySelect: React.FC<{ value: FinancingCountry | null; onChange: (c: FinancingCountry | null) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation('calculators');
  const id = useId();
  return (
    <div className="max-w-sm">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-800">
        {t('financing.country.label', { defaultValue: 'Where is the property?' })}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : (e.target.value as FinancingCountry))}
        className="mt-1 block w-full min-h-[44px] rounded-xl border border-neutral-300 bg-white px-3 text-base text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        <option value="">{t('financing.country.any', { defaultValue: 'Not decided yet' })}</option>
        {FINANCING_COUNTRIES.map((c) => (
          <option key={c} value={c}>{t(`financing.country.names.${c}`, { defaultValue: COUNTRY_NAMES[c] })}</option>
        ))}
      </select>
      <p className="mt-1 text-xs text-neutral-700">{t('financing.country.hint', { defaultValue: 'Amounts are always in euros, whichever country you choose.' })}</p>
    </div>
  );
};

export default CountrySelect;
