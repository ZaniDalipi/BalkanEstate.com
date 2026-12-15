import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/types';
import ListingSection from './ListingSection';
import SizeSection from './SizeSection';
import BuildingSection from './BuildingSection';
import AmenitiesSection from './AmenitiesSection';
import DistanceSection from './DistanceSection';
import KeywordsField from './KeywordsField';

interface MoreFiltersPanelProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
  /** Listings matching right now, or null while they load. */
  resultCount: number | null;
  /** The page's own Reset Filters. */
  onResetAll: () => void;
  /** Close the panel to look at the results. */
  onDone: () => void;
}

/**
 * Everything past the quick chips, in one scrolling glass panel: listing,
 * size, amenities and views, the building, distances and keywords. Choices apply as they are made, so
 * the count in the footer is always the one "See results" will show.
 */
const MoreFiltersPanel: React.FC<MoreFiltersPanelProps> = ({ filters, onFiltersChange, resultCount, onResetAll, onDone }) => {
  const { t } = useTranslation('search');
  return (
    <div className="flex max-h-[min(78vh,46rem)] flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain p-5">
        <ListingSection filters={filters} onFiltersChange={onFiltersChange} />
        <SizeSection filters={filters} onFiltersChange={onFiltersChange} />
        <AmenitiesSection filters={filters} onFiltersChange={onFiltersChange} />
        <BuildingSection filters={filters} onFiltersChange={onFiltersChange} />
        <DistanceSection filters={filters} onFiltersChange={onFiltersChange} />
        <KeywordsField keywords={filters.amenities ?? []} onChange={(amenities) => onFiltersChange({ amenities })} />
      </div>
      <div className="flex items-center gap-3 border-t border-neutral-200/80 p-4">
        <button type="button" onClick={onResetAll} className="min-h-11 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary/5">
          {t('mapQuickFilters.resetAll', 'Reset all filters')}
        </button>
        <button
          type="button"
          onClick={onDone}
          aria-busy={resultCount === null}
          className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          {resultCount === null ? (
            <span aria-hidden="true" className="h-3 w-24 rounded-full bg-white/40 animate-shimmer motion-reduce:animate-none" />
          ) : (
            t('mapQuickFilters.seeResults', { count: resultCount, defaultValue: 'See {{count}} results' })
          )}
          {resultCount === null && <span className="sr-only">{t('mapQuickFilters.counting', 'Counting results')}</span>}
        </button>
      </div>
    </div>
  );
};

export default MoreFiltersPanel;
