import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { getCountryCityNames } from '@/src/shared/geo';
import { EXPLORER_PROPERTY_TYPES, isExplorerPropertyType } from '../../domain/explorerSearch';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useCountryName } from '../hooks/useCountryName';

const FIELD = 'min-h-[44px] w-full rounded-xl border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] px-2.5 text-sm text-[var(--bx-ink)] outline-none sm:px-3 focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] disabled:opacity-55';
const LABEL = 'mb-1 block text-xs font-medium text-[var(--bx-ink-soft)]';

/** A labelled field; the label names only itself (not the options inside the select). */
const Field: React.FC<{ id: string; label: string; children: React.ReactNode }> = ({ id, label, children }) => (
  <div className="min-w-0"><label htmlFor={id} className={LABEL}>{label}</label>{children}</div>
);

/** Buy/Rent, country, city, type and Search — the same selection the map holds. */
export const ExplorerSearchBar: React.FC<{ explorer: BalkanExplorer }> = ({ explorer }) => {
  const { t } = useTranslation(['home', 'common']);
  const nameOf = useCountryName();
  const uid = useId();
  const ids = { country: `${uid}-country`, city: `${uid}-city`, type: `${uid}-type`, hint: `${uid}-hint` };
  const { filters, selected } = explorer;
  const known = selected ? getCountryCityNames(selected.name) : [];
  // A city picked from the card's list may not be in the catalogue; keep it selectable.
  const cities = filters.city && !known.includes(filters.city) ? [filters.city, ...known] : known;
  const deals = [['sale', t('home:explorer.buy', 'Buy')], ['rent', t('home:explorer.rent', 'Rent')]] as const;

  return (
    <form role="search" aria-label={t('home:explorer.searchLabel', 'Search properties')} className="grid grid-cols-2 gap-3"
      onSubmit={(e) => { e.preventDefault(); explorer.submit(); }}>
      <div role="radiogroup" aria-label={t('home:explorer.dealLabel', 'I want to')} className="col-span-2 grid grid-cols-2 rounded-2xl bg-[var(--bx-segment)] p-1">
        {deals.map(([deal, label]) => (
          <button key={deal} type="button" role="radio" aria-checked={filters.deal === deal} onClick={() => explorer.setDeal(deal)}
            className={`min-h-[44px] rounded-xl text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] ${filters.deal === deal ? 'bg-[var(--bx-surface-strong)] text-[var(--bx-accent-ink)] shadow' : 'text-[var(--bx-ink-soft)]'}`}>
            {label}
          </button>
        ))}
      </div>
      <Field id={ids.country} label={t('home:explorer.country', 'Country')}>
        <select id={ids.country} className={FIELD} value={filters.countryKey ?? ''} onChange={(e) => explorer.selectCountry(e.target.value || null)}>
          <option value="">{t('home:explorer.allCountries', 'All countries')}</option>
          {explorer.countries.map((c) => <option key={c.key} value={c.key}>{c.flag} {nameOf(c)}</option>)}
        </select>
      </Field>
      <Field id={ids.city} label={t('home:explorer.city', 'City')}>
        <select id={ids.city} className={FIELD} value={filters.city} disabled={!selected} onChange={(e) => explorer.selectCity(e.target.value)}
          title={selected ? undefined : t('home:explorer.cityDisabled', 'Choose a country first')}
          aria-describedby={selected ? undefined : ids.hint}>
          <option value="">{t('home:explorer.anyCity', 'Any city')}</option>
          {cities.map((city) => <option key={city} value={city}>{city}</option>)}
        </select>
        {!selected && <span id={ids.hint} className="sr-only">{t('home:explorer.cityDisabled', 'Choose a country first')}</span>}
      </Field>
      <Field id={ids.type} label={t('home:explorer.propertyType', 'Property type')}>
        <select id={ids.type} className={FIELD} value={filters.propertyType} onChange={(e) => isExplorerPropertyType(e.target.value) && explorer.setPropertyType(e.target.value)}>
          {EXPLORER_PROPERTY_TYPES.map((type) => (
            <option key={type} value={type}>{type === 'any' ? t('home:explorer.anyType', 'Any type') : t(`common:propertyTypes.${type}`, type)}</option>
          ))}
        </select>
      </Field>
      <button type="submit" className="min-h-[44px] self-end rounded-xl bg-[var(--bx-accent)] px-5 text-sm font-semibold text-white shadow-md outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] focus-visible:ring-offset-2">
        {t('home:explorer.search', 'Search')}
      </button>
    </form>
  );
};
