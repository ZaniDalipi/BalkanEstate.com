import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters, SellerType } from '@/src/shared/types/models';
import { choiceClass } from '../quickFilterStyles';
import FilterCheckbox from './FilterCheckbox';
import FilterSelect from './FilterSelect';
import SectionTitle from './SectionTitle';
import { LISTED_WITHIN, PRICE_INCREASED_FIELD, PRICE_REDUCED_FIELD } from './moreFilterFields';

interface ListingSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

const SELLERS: readonly { value: SellerType; labelKey: string; fallback: string }[] = [
  { value: 'any', labelKey: 'sellerTypes.any', fallback: 'Any' },
  { value: 'agent', labelKey: 'sellerTypes.agent', fallback: 'Agent' },
  { value: 'private', labelKey: 'sellerTypes.private', fallback: 'Private Seller' },
];

/** Who listed it and how recently, then how its price has moved. */
const ListingSection: React.FC<ListingSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  return (
    <>
      <section className="space-y-3">
        <SectionTitle>{t('mapQuickFilters.listing', 'Listing')}</SectionTitle>
        <div role="group" aria-label={t('filters.sellerType', 'Seller Type')} className="grid grid-cols-3 gap-1.5">
          {SELLERS.map((seller) => (
            <button
              key={seller.value}
              type="button"
              aria-pressed={filters.sellerType === seller.value}
              onClick={() => onFiltersChange({ sellerType: seller.value })}
              className={choiceClass(filters.sellerType === seller.value)}
            >
              {t(seller.labelKey, seller.fallback)}
            </button>
          ))}
        </div>
        <FilterSelect
          label={t('filters.daysOnMarket', 'Listed within')}
          value={filters.maxDaysListed}
          options={LISTED_WITHIN.map((o) => ({ value: o.value, label: t(o.labelKey, o.fallback) }))}
          onChange={(maxDaysListed) => onFiltersChange({ maxDaysListed })}
        />
      </section>
      <section>
        <SectionTitle>{t('mapQuickFilters.listingUpdates', 'Listing updates')}</SectionTitle>
        {[PRICE_REDUCED_FIELD, PRICE_INCREASED_FIELD].map((field) => (
          <FilterCheckbox
            key={field.key}
            label={t(field.labelKey, field.fallback)}
            checked={filters[field.key] === true}
            onChange={(on) => onFiltersChange({ [field.key]: on ? true : null })}
          />
        ))}
      </section>
    </>
  );
};

export default ListingSection;
