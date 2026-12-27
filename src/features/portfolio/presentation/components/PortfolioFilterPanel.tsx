import React from 'react';
import { useTranslation } from 'react-i18next';
import { countFilters, NO_FILTERS, ROOM_STEPS, BUILDS, type FilterOptions, type PortfolioFilters, type RoomStep } from '../../domain/portfolioFilters';
import ChoiceField from './ChoiceField';
import RangeField from './RangeField';

interface PortfolioFilterPanelProps {
  id: string;
  filters: PortfolioFilters;
  options: FilterOptions;
  /** How many listings the filters leave. */
  total: number;
  onChange: (change: Partial<PortfolioFilters>) => void;
  onDone: () => void;
}

/** What the listings can be narrowed by. Each choice works at once; a filter with nothing to choose between is left out. */
const PortfolioFilterPanel: React.FC<PortfolioFilterPanelProps> = ({ id, filters, options, total, onChange, onDone }) => {
  const { t } = useTranslation(['property', 'search', 'common']);
  const any = t('search:filters.anyBedrooms', 'Any');
  const count = countFilters(filters);
  const orMore = (n: RoomStep) => `${n}+`;
  const builds = { ready: t('search:constructionOptions.ready', 'Ready to move in'), 'under-construction': t('search:constructionOptions.underConstruction', 'Under construction') };

  return (
    <div id={id} role="group" aria-label={t('search:filters.filters', 'Filters')} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 motion-safe:animate-fade-in">
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-4">
        {(options.kinds.length > 1 || filters.kind) && (
          <ChoiceField label={t('search:filters.propertyType', 'Property Type')} any={t('search:filters.allTypes', 'All Types')} value={filters.kind}
            choices={options.kinds} name={(kind) => t(`property:types.${kind}`, kind)} onChange={(kind) => onChange({ kind })} />
        )}
        {(options.cities.length > 1 || filters.city) && (
          <ChoiceField label={t('common:placeFilter.city', 'City')} any={t('common:placeFilter.allCities', 'All cities')} value={filters.city}
            choices={options.cities} name={String} onChange={(city) => onChange({ city })} />
        )}
        {(options.beds || filters.beds) && (
          <ChoiceField label={t('search:filters.bedrooms', 'Bedrooms')} any={any} value={filters.beds}
            choices={ROOM_STEPS} name={orMore} onChange={(beds) => onChange({ beds })} className="col-span-1" />
        )}
        {(options.baths || filters.baths) && (
          <ChoiceField label={t('search:filters.bathrooms', 'Bathrooms')} any={any} value={filters.baths}
            choices={ROOM_STEPS} name={orMore} onChange={(baths) => onChange({ baths })} className="col-span-1" />
        )}
        <RangeField label={t('search:filters.priceRange', 'Price Range')} unit="€" range={{ min: filters.minPrice, max: filters.maxPrice }}
          onChange={({ min, max }) => onChange({ minPrice: min, maxPrice: max })} />
        <RangeField label={t('search:filters.areaRange', 'Area (m²)')} unit="m²" range={{ min: filters.minSize, max: filters.maxSize }}
          onChange={({ min, max }) => onChange({ minSize: min, maxSize: max })} />
        {(options.builds || filters.build) && (
          <ChoiceField label={t('search:filters.constructionStatus', 'Construction')} any={any} value={filters.build}
            choices={BUILDS} name={(build) => builds[build]} onChange={(build) => onChange({ build })} className="col-span-2" />
        )}
        <div className={`col-span-2 flex flex-wrap items-center justify-end gap-2 self-end lg:-col-end-1 ${count === 0 ? 'sm:hidden' : ''}`}>
          {count > 0 && (
            <button type="button" onClick={() => onChange(NO_FILTERS)} className="min-h-11 rounded-xl px-4 text-sm font-semibold text-primary hover:underline">
              {t('search:filters.resetFilters', 'Reset Filters')}
            </button>
          )}
          <button type="button" onClick={onDone} className="min-h-11 flex-1 rounded-xl bg-primary px-4 text-sm font-semibold text-white sm:hidden">
            {t('property:portfolio.showResults', { total, defaultValue: 'Show results ({{total}})' })}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PortfolioFilterPanel;
