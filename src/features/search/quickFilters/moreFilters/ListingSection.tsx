import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters, SellerType } from '@/types';
import { choiceClass } from '../quickFilterStyles';
import FilterCheckbox from './FilterCheckbox';
import { LISTED_WITHIN, PRICE_REDUCED_FIELD } from './moreFilterFields';

interface ListingSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

const SELLERS: readonly { value: SellerType; labelKey: string; fallback: string }[] = [
  { value: 'any', labelKey: 'sellerTypes.any', fallback: 'Any' },
  { value: 'agent', labelKey: 'sellerTypes.agent', fallback: 'Agent' },
  { value: 'private', labelKey: 'sellerTypes.private', fallback: 'Private Seller' },
];

/** Who listed it, how recently, and whether its price came down. */
const ListingSection: React.FC<ListingSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-neutral-800">{t('mapQuickFilters.listing', 'Listing')}</h3>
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
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-neutral-600">{t('filters.daysOnMarket', 'Listed within')}</span>
        <select
          value={filters.maxDaysListed ?? ''}
          onChange={(e) => onFiltersChange({ maxDaysListed: e.target.value ? Number(e.target.value) : null })}
          className="block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">{t('options.any', 'Any')}</option>
          {LISTED_WITHIN.map((option) => (
            <option key={option.days} value={option.days}>{t(option.labelKey, option.fallback)}</option>
          ))}
        </select>
      </label>
      <FilterCheckbox
        label={t(PRICE_REDUCED_FIELD.labelKey, PRICE_REDUCED_FIELD.fallback)}
        checked={filters.hasDiscount === true}
        onChange={(on) => onFiltersChange({ hasDiscount: on ? true : null })}
      />
    </section>
  );
};

export default ListingSection;
