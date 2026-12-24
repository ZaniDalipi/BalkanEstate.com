import React from 'react';
import { useTranslation } from 'react-i18next';
import { SpinnerIcon } from '@/src/shared/icons';

/** Search, Reset and Save search, under the desktop filter panel. */
const SearchActions: React.FC<{
  onSearchClick: () => void;
  isSearchingLocation: boolean;
  onResetFilters: () => void;
  onSaveSearch: () => void;
  isSaving: boolean;
}> = ({ onSearchClick, isSearchingLocation, onResetFilters, onSaveSearch, isSaving }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <div className="px-4 py-2 flex-shrink-0 space-y-2 landscape:space-y-0 landscape:order-3 landscape:p-0 landscape:flex landscape:items-center landscape:gap-1.5">
      <button
        onClick={onSearchClick}
        disabled={isSearchingLocation}
        className="w-full landscape:w-auto py-2.5 landscape:py-1 px-4 landscape:px-3 landscape:text-[0.6875rem] whitespace-nowrap bg-primary text-white font-bold rounded-lg shadow-md hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-wait flex items-center justify-center gap-2"
      >
        {isSearchingLocation ? (
          <>
            <SpinnerIcon className="w-5 h-5" />
            <span>{t('search:ai.searching')}</span>
          </>
        ) : (
          t('search:searchButton')
        )}
      </button>
      <div className="flex items-center gap-2 landscape:gap-1.5">
        <button
          onClick={onResetFilters}
          className="flex-1 landscape:flex-none py-2 px-4 landscape:py-1 landscape:px-2.5 border border-neutral-300 text-neutral-600 rounded-lg text-sm landscape:text-[0.6875rem] whitespace-nowrap font-bold bg-white hover:bg-neutral-100 transition-colors"
          aria-label={t('search:filters.resetFilters')}
        >
          {t('search:filters.resetFilters')}
        </button>
        <button
          onClick={onSaveSearch}
          disabled={isSaving}
          className="flex-1 landscape:flex-none py-2 px-4 landscape:py-1 landscape:px-2.5 border border-primary text-primary rounded-lg text-sm landscape:text-[0.6875rem] whitespace-nowrap font-bold bg-white hover:bg-primary-light disabled:opacity-50 disabled:cursor-wait flex items-center justify-center gap-2 transition-colors"
        >
          {isSaving ? (
            <>
              <svg className="animate-spin h-4 w-4 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {t('search:ai.searching')}
            </>
          ) : (
            t('search:savedSearch.saveSearch')
          )}
        </button>
      </div>
    </div>
  );
};

export default SearchActions;
