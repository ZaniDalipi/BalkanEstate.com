import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { AdjustmentsHorizontalIcon } from '@/src/shared/icons';
import QuickFilterChip from './QuickFilterChip';
import PriceQuickPanel from './PriceQuickPanel';
import BedsBathsQuickPanel from './BedsBathsQuickPanel';
import PropertyTypeQuickPanel from './PropertyTypeQuickPanel';
import { bedsBathsSummary, priceSummary, propertyTypeSummary } from '../../../domain/quickFilters/quickFilterSummary';
import MoreFiltersPanel from './moreFilters/MoreFiltersPanel';
import { countMoreFilters } from './moreFilters/moreFilterFields';

type QuickFilter = 'price' | 'bedsBaths' | 'propertyType' | 'more';

interface QuickFilterBarProps {
  filters: Filters;
  /** Change one or more filters as a single search (a price range is two fields). */
  onFiltersChange: (patch: Partial<Filters>) => void;
  /** Listings matching right now, or null while they load (More filters' "See N results"). */
  resultCount: number | null;
  /** The page's own Reset Filters. */
  onResetAll: () => void;
  /**
   * The property types this page lists (rentals offer a few), every type when
   * left out, or null to leave the chip out where the type is fixed (villas).
   */
  propertyTypes?: readonly Filters['propertyType'][] | null;
}

/**
 * The filters people reach for most, on the map beside its search pill: price,
 * beds & baths and property type, each a glass chip that names what is chosen.
 * One panel is open at a time; everything else is in the More filters panel.
 */
const QuickFilterBar: React.FC<QuickFilterBarProps> = ({ filters, onFiltersChange, resultCount, onResetAll, propertyTypes }) => {
  const { t } = useTranslation('search');
  const [open, setOpen] = useState<QuickFilter | null>(null);
  const moreLabel = t('filters.moreFilters', 'More Filters');
  const moreCount = countMoreFilters(filters);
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
          livingRooms={filters.livingRooms}
          kitchens={filters.minKitchens ?? null}
          onChange={onFiltersChange}
        />
      </QuickFilterChip>
      {propertyTypes !== null && (
        <QuickFilterChip label={t('filters.propertyType', 'Property Type')} summary={propertyTypeSummary(filters, t)} {...chip('propertyType')}>
          <PropertyTypeQuickPanel types={propertyTypes} value={filters.propertyType} onChange={(type) => onFiltersChange({ propertyType: type })} />
        </QuickFilterChip>
      )}
      <QuickFilterChip
        label={moreLabel}
        summary={moreCount > 0 ? `${moreLabel} · ${moreCount}` : null}
        icon={<AdjustmentsHorizontalIcon className="h-4 w-4 flex-shrink-0" />}
        panelClassName="w-[min(28rem,calc(100vw-2rem))] overflow-hidden"
        {...chip('more')}
      >
        <MoreFiltersPanel
          filters={filters}
          onFiltersChange={onFiltersChange}
          resultCount={resultCount}
          onResetAll={onResetAll}
          onDone={() => setOpen(null)}
        />
      </QuickFilterChip>
    </div>
  );
};

export default QuickFilterBar;
