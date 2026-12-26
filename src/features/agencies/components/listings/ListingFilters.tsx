import React from 'react';
import { useTranslation } from 'react-i18next';
import { PROPERTY_TYPE_OPTIONS } from '@/src/shared/constants/propertyTypes';
import type { ChooseListings } from '../../hooks/useAgencyListingChoice';
import { isNarrowed, LISTING_SORTS, NO_FILTERS, type ListingChoice, type ListingSort } from '../../domain/agencyListings';
import ListingPriceFields from './ListingPriceFields';
import ListingSearchField from './ListingSearchField';
import { LISTING_FIELD } from './fieldStyle';

interface ListingFiltersProps {
  choice: ListingChoice;
  choose: ChooseListings;
  /** The property types the agency has; all of them while that is unknown. */
  types: readonly string[] | undefined;
}

const BEDS = [1, 2, 3, 4, 5];

/** Search, property type, bedrooms, price and order of an agency's listings. */
const ListingFilters: React.FC<ListingFiltersProps> = ({ choice, choose, types }) => {
  const { t } = useTranslation(['search', 'rental', 'seller']);
  const offered = PROPERTY_TYPE_OPTIONS.filter(({ value }) => !types || types.includes(value) || value === choice.type);
  const sortLabel: Record<ListingSort, string> = {
    newest: t('search:sort.newest', 'Newest'),
    price_asc: t('search:sort.priceAsc', 'Price: Low to High'),
    price_desc: t('search:sort.priceDesc', 'Price: High to Low'),
    area_desc: t('rental:filters.sqftHigh', 'Largest First'),
  };
  const bedsLabel = t('search:filters.bedrooms', 'Bedrooms');

  return (
    <div className="space-y-3">
      <ListingSearchField q={choice.q} onSearch={(q) => choose({ q })} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 items-start">
        <select
          aria-label={t('search:filters.propertyType', 'Property Type')}
          value={choice.type ?? ''}
          onChange={(event) => choose({ type: offered.find(({ value }) => value === event.target.value)?.value ?? null })}
          className={LISTING_FIELD}
        >
          <option value="">{t('search:filters.allTypes', 'All Types')}</option>
          {offered.map(({ value, labelKey, fallback }) => <option key={value} value={value}>{t(`seller:${labelKey}`, fallback)}</option>)}
        </select>
        <select
          aria-label={bedsLabel}
          value={choice.beds ?? ''}
          onChange={(event) => choose({ beds: Number(event.target.value) || null })}
          className={LISTING_FIELD}
        >
          <option value="">{bedsLabel}</option>
          {BEDS.map((beds) => <option key={beds} value={beds}>{`${bedsLabel}: ${beds}+`}</option>)}
        </select>
        <ListingPriceFields choice={choice} onChange={choose} />
        <select
          aria-label={t('search:filters.sortBy', 'Sort by')}
          value={choice.sort}
          onChange={(event) => choose({ sort: LISTING_SORTS.find((sort) => sort === event.target.value) })}
          className={`${LISTING_FIELD} col-span-2 lg:col-span-1`}
        >
          {LISTING_SORTS.map((sort) => <option key={sort} value={sort}>{sortLabel[sort]}</option>)}
        </select>
      </div>
      {isNarrowed(choice) && (
        <button type="button" onClick={() => choose(NO_FILTERS)} className="min-h-11 text-sm font-medium text-primary hover:underline">
          {t('search:filters.resetFilters', 'Reset Filters')}
        </button>
      )}
    </div>
  );
};

export default ListingFilters;
