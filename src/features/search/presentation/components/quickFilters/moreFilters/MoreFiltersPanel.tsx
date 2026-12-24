import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { Button } from '@/src/shared/components/ui/liquid-glass-button';
import { CircleSpinner } from '@/src/shared/components/ui/CircleSpinner';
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
      <div className="flex items-center gap-3 border-t border-white/60 bg-white/40 p-4 backdrop-blur-md">
        <Button variant="glass" type="button" onClick={onResetAll} className="min-h-11 !rounded-full px-4 text-sm font-semibold text-primary">
          {t('mapQuickFilters.resetAll', 'Reset all filters')}
        </Button>
        <Button
          variant="cool"
          type="button"
          onClick={onDone}
          aria-busy={resultCount === null}
          className="min-h-11 flex-1 !rounded-full px-4 text-sm font-semibold"
        >
          {resultCount === null ? (
            <>
              <CircleSpinner size="xs" tone="onPrimary" label={t('mapQuickFilters.counting', 'Counting results')} />
              <span aria-hidden="true">{t('mapQuickFilters.counting', 'Counting results')}</span>
            </>
          ) : (
            t('mapQuickFilters.seeResults', { count: resultCount, defaultValue: 'See {{count}} results' })
          )}
        </Button>
      </div>
    </div>
  );
};

export default MoreFiltersPanel;
