import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { ChevronUpIcon, ChevronDownIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Suggestion } from '../../../../domain/suggestion';
import type { OnFilterChange } from '../propertyListProps';
import BasicFilters from './BasicFilters';
import AdvancedFilters from './AdvancedFilters';

/** The search form: the basic filters, then the advanced ones behind a fold. */
const FilterControls: React.FC<{
  filters: Filters;
  onFilterChange: OnFilterChange;
  onSearchClick: () => void;
  onSelectSuggestion?: (suggestion: Suggestion) => void;
}> = ({ filters, onFilterChange, onSearchClick, onSelectSuggestion }) => {
  const { t } = useTranslation(['search', 'common']);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  return (
    <div className="space-y-4">
      <BasicFilters filters={filters} onFilterChange={onFilterChange} onSearchClick={onSearchClick} onSelectSuggestion={onSelectSuggestion} />
      <div className="border-t border-neutral-200 pt-4">
        <button type="button" onClick={() => setIsAdvancedOpen(!isAdvancedOpen)} className="w-full flex justify-between items-center text-left">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800"><SoftIcon name="sliders" className="w-6 h-6" />{t('search:filters.advancedFilters')}</h3>
          {isAdvancedOpen ? <ChevronUpIcon className="w-5 h-5 text-neutral-500" /> : <ChevronDownIcon className="w-5 h-5 text-neutral-500" />}
        </button>
        {isAdvancedOpen && <AdvancedFilters filters={filters} onFilterChange={onFilterChange} />}
      </div>
    </div>
  );
};

export default FilterControls;
