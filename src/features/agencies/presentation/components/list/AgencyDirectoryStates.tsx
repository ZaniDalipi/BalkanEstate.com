import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { DirectoryFilter } from '../../../domain/agencyDirectory';

/** The list could not be loaded: the reason and a retry. */
export const AgencyDirectoryError: React.FC<{ error: string; onRetry: () => void }> = ({ error, onRetry }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-gradient-to-br from-red-50 to-white rounded-2xl sm:rounded-3xl border-2 border-red-100 p-8 sm:p-12 text-center">
      <SoftIcon name="warning" className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6" />
      <h3 className="text-xl sm:text-2xl font-bold text-red-900 mb-2 sm:mb-3">{t('agencies.unableToLoad')}</h3>
      <p className="text-red-700 mb-4 sm:mb-6 max-w-md mx-auto text-sm sm:text-base">{error}</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 sm:gap-3 bg-gradient-to-r from-red-600 to-red-700 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-semibold hover:shadow-lg transition-all text-sm sm:text-base"
      >
        {t('agencies.tryAgain')}
      </button>
    </div>
  );
};

/** While the agencies load. */
export const AgencyDirectoryLoading: React.FC = () => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-gray-100 p-10 sm:p-16">
      <div className="max-w-md mx-auto">
        <div className="w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-4 sm:mb-6 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary-dark rounded-full opacity-20 animate-ping"></div>
          <div className="absolute inset-0 bg-white/95 shadow-lg ring-1 ring-primary/10 rounded-full flex items-center justify-center">
            <SoftIcon name="search" className="w-16 h-16 sm:w-24 sm:h-24 animate-pulse" />
          </div>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-center text-gray-900 mb-2 sm:mb-3">
          {t('agencies.findingAgencies')}
        </h3>
        <p className="text-center text-gray-600 text-sm sm:text-base">
          {t('agencies.searchingNetwork')}
        </p>
        <div className="flex justify-center gap-2 mt-4">
          <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
          <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
          <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
        </div>
      </div>
    </div>
  );
};

/** No agencies (none match, none yet, or the agent has none): offers to create one. */
export const AgencyDirectoryEmpty: React.FC<{ filter: DirectoryFilter; searchQuery: string; onCreate: () => void }> = ({ filter, searchQuery, onCreate }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl sm:rounded-3xl border-2 border-gray-200 p-10 sm:p-16 text-center">
      <div className="max-w-md mx-auto">
        <div className="w-32 h-32 sm:w-40 sm:h-40 mx-auto mb-4 sm:mb-6 relative">
          <div className="absolute inset-0 bg-gray-200 rounded-2xl flex items-center justify-center transform rotate-6">
            <SoftIcon name="building" className="w-16 h-16 sm:w-20 sm:h-20" />
          </div>
          <div className="absolute top-0 right-0 w-6 h-6 sm:w-8 sm:h-8 bg-amber-100 rounded-full flex items-center justify-center animate-bounce">
            <SoftIcon name="sparkles" className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 sm:mb-3">
          {searchQuery ? t('agencies.noAgenciesFound') :
           filter === 'myAgency' ? t('agencies.noAgencyFound') : t('agencies.noAgenciesYet')}
        </h3>
        <p className="text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base">
          {searchQuery
            ? t('agencies.adjustCriteria')
            : filter === 'myAgency'
              ? t('agencies.noAgencyCreated')
              : t('agencies.beFirstAgency')}
        </p>
        <button
          onClick={onCreate}
          className="inline-flex items-center gap-2 sm:gap-3 bg-gradient-to-r from-primary to-primary-dark text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-semibold hover:shadow-xl hover:scale-105 transition-all text-sm sm:text-base"
        >
          <SoftIcon name="building" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
          {t('agencies.createAgency')}
        </button>
      </div>
    </div>
  );
};
