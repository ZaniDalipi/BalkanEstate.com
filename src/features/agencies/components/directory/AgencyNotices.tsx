import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The list could not be loaded. */
export const AgenciesFailed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { t } = useTranslation(['agents', 'common']);
  return (
    <div role="alert" className="bg-red-50 rounded-2xl sm:rounded-2xl border-2 border-red-100 p-8 sm:p-12 text-center">
      <SoftIcon name="warning" className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6" />
      <h3 className="text-xl sm:text-2xl font-bold text-red-900 mb-2 sm:mb-3">{t('agencies.unableToLoad')}</h3>
      <p className="text-red-700 mb-4 sm:mb-6 max-w-md mx-auto text-sm sm:text-base">{t('common:errors.genericError', 'An error occurred. Please try again later.')}</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 sm:gap-3 bg-red-600 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-semibold hover:shadow-lg transition-all text-sm sm:text-base"
      >
        {t('agencies.tryAgain')}
      </button>
    </div>
  );
};

interface NoAgenciesProps {
  /** Text or a filter is narrowing the list. */
  searching: boolean;
  mine: boolean;
  onCreate: () => void;
  onClear: () => void;
}

/** Nothing to list: why, and what to do next. */
export const NoAgencies: React.FC<NoAgenciesProps> = ({ searching, mine, onCreate, onClear }) => {
  const { t } = useTranslation('agents');
  return (
    <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl sm:rounded-2xl border-2 border-gray-200 p-10 sm:p-16 text-center">
      <div className="max-w-md mx-auto">
        <div className="w-32 h-32 sm:w-40 sm:h-40 mx-auto mb-4 sm:mb-6 relative">
          <div className="absolute inset-0 bg-gray-200 rounded-2xl flex items-center justify-center transform rotate-6">
            <SoftIcon name="building" className="w-16 h-16 sm:w-20 sm:h-20" />
          </div>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 sm:mb-3">
          {searching ? t('agencies.noAgenciesFound') :
           mine ? t('agencies.noAgencyFound') : t('agencies.noAgenciesYet')}
        </h3>
        <p className="text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base">
          {searching
            ? t('agencies.adjustCriteria')
            : mine
              ? t('agencies.noAgencyCreated')
              : t('agencies.beFirstAgency')}
        </p>
        {searching && (
          <button
            type="button"
            onClick={onClear}
            className="mb-3 min-h-11 w-full sm:mb-0 sm:mr-3 sm:w-auto rounded-xl sm:rounded-2xl border-2 border-primary px-6 py-3 text-sm sm:text-base font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            {t('filters.clearAllFilters')}
          </button>
        )}
        <button
          onClick={onCreate}
          className="inline-flex items-center gap-2 sm:gap-3 bg-primary text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-semibold hover:shadow-xl transition-all text-sm sm:text-base"
        >
          <SoftIcon name="building" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
          {t('agencies.createAgency')}
        </button>
      </div>
    </div>
  );
};
