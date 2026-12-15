import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/types';
import { AdjustmentsHorizontalIcon } from '@/constants';
import QuickFilterChip from './QuickFilterChip';
import PriceQuickPanel from './PriceQuickPanel';
import BedsBathsQuickPanel from './BedsBathsQuickPanel';
import PropertyTypeQuickPanel from './PropertyTypeQuickPanel';
import { bedsBathsSummary, priceSummary, propertyTypeSummary } from './quickFilterSummary';
import { GLASS_SURFACE } from './quickFilterStyles';

type QuickFilter = 'price' | 'bedsBaths' | 'propertyType';

interface QuickFilterBarProps {
  filters: Filters;
  /** Change one or more filters as a single search (a price range is two fields). */
  onFiltersChange: (patch: Partial<Filters>) => void;
  /** Bring back the full filter panel (the list folded away holds it). */
  onMoreFilters: () => void;
  /**
   * The property types this page lists (rentals offer a few), every type when
   * left out, or null to leave the chip out where the type is fixed (villas).
   */
  propertyTypes?: readonly Filters['propertyType'][] | null;
}

/**
 * The filters people reach for most, on the map beside its search pill: price,
 * beds & baths and property type, each a glass chip that names what is chosen.
 * One panel is open at a time; everything else is one tap away in More filters.
 */
const QuickFilterBar: React.FC<QuickFilterBarProps> = ({ filters, onFiltersChange, onMoreFilters, propertyTypes }) => {
  const { t } = useTranslation('search');
  const [open, setOpen] = useState<QuickFilter | null>(null);
  const chip = (id: QuickFilter) => ({
    open: open === id,
    onOpenChange: (next: boolean) => setOpen(next ? id : null),
  });

  return (
    <div role="group" aria-label={t('mapQuickFilters.label', 'Quick filters')} className="flex flex-wrap items-start gap-2">
      <QuickFilterChip label={t('mapQuickFilters.price', 'Price')} summary={priceSummary(filters, t)} {...chip('price')}>
        <PriceQuickPanel
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          onApply={(min, max) => {
            onFiltersChange({ minPrice: min, maxPrice: max });
            setOpen(null);
          }}
        />
      </QuickFilterChip>
      <QuickFilterChip label={t('mapQuickFilters.bedsBaths', 'Beds & baths')} summary={bedsBathsSummary(filters, t)} {...chip('bedsBaths')}>
        <BedsBathsQuickPanel
          beds={filters.beds}
          baths={filters.baths}
          onBedsChange={(beds) => onFiltersChange({ beds })}
          onBathsChange={(baths) => onFiltersChange({ baths })}
        />
      </QuickFilterChip>
      {propertyTypes !== null && (
        <QuickFilterChip label={t('filters.propertyType', 'Property Type')} summary={propertyTypeSummary(filters, t)} {...chip('propertyType')}>
          <PropertyTypeQuickPanel types={propertyTypes} value={filters.propertyType} onChange={(type) => onFiltersChange({ propertyType: type })} />
        </QuickFilterChip>
      )}
      <button
        type="button"
        onClick={onMoreFilters}
        className={`${GLASS_SURFACE} pointer-events-auto flex min-h-12 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap text-neutral-700 transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50`}
      >
        <AdjustmentsHorizontalIcon className="h-4 w-4" />
        {t('filters.moreFilters', 'More Filters')}
      </button>
    </div>
  );
};

export default QuickFilterBar;
