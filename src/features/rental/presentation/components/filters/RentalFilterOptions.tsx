import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { bedroomOptionLabel } from '@/src/shared/property/bedroomFilter';
import {
  RENTAL_BATH_COUNTS, RENTAL_BED_COUNTS, RENTAL_FURNISHING, RENTAL_PROPERTY_TYPES, RENTAL_SORTS,
} from '../../../domain/rentalFilterOptions';

/** <option> lists shared by both rental filter layouts. */
export const CountryOptions: React.FC = () => {
  const { t } = useTranslation(['rental']);
  return (
    <>
      <option value="any">{t('rental:filters.allCountries')}</option>
      {Object.entries(BALKAN_COUNTRIES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
    </>
  );
};

export const PropertyTypeOptions: React.FC = () => {
  const { t } = useTranslation(['rental', 'seller']);
  return (
    <>
      <option value="any">{t('rental:filters.allTypes')}</option>
      {RENTAL_PROPERTY_TYPES.map(type => <option key={type} value={type}>{t(`seller:propertyTypes.${type}`)}</option>)}
    </>
  );
};

export const FurnishingOptions: React.FC = () => {
  const { t } = useTranslation(['rental', 'common']);
  return (
    <>
      <option value="any">{t('common:any')}</option>
      {RENTAL_FURNISHING.map(f => <option key={f} value={f}>{t(`rental:furnishing.${f}`)}</option>)}
    </>
  );
};

export const SortOptions: React.FC = () => {
  const { t } = useTranslation(['rental']);
  return <>{RENTAL_SORTS.map(s => <option key={s.value} value={s.value}>{t(s.labelKey)}</option>)}</>;
};

export const BedOptions: React.FC<{ filters: Filters }> = ({ filters }) => {
  const { t } = useTranslation(['common']);
  return (
    <>
      <option value="">{t('common:any')}</option>
      {RENTAL_BED_COUNTS.map(n => <option key={n} value={n}>{bedroomOptionLabel(n, filters)}</option>)}
    </>
  );
};

export const BathOptions: React.FC = () => {
  const { t } = useTranslation(['common']);
  return (
    <>
      <option value="">{t('common:any')}</option>
      {RENTAL_BATH_COUNTS.map(n => <option key={n} value={n}>{n}+</option>)}
    </>
  );
};
