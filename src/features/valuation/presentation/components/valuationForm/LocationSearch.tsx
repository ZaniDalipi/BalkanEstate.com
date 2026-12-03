import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { formatCityPlace, formatGeocodedPlace } from '@/shared/geo';
import { SoftIcon } from '@/src/shared/illustrations';
import type { useLocationSearch } from '../../hooks/useLocationSearch';

interface LocationSearchProps {
  search: ReturnType<typeof useLocationSearch>;
  city: string;
  country: string;
}

/** Section 1: find the address; the picked city and country are confirmed under it. */
const LocationSearch: React.FC<LocationSearchProps> = ({ search, city, country }) => {
  const { t } = useTranslation(['valuation']);
  return (
  <div className="space-y-3">
    <div className="flex items-center gap-2 mb-4">
      <SoftIcon name="pin" className="w-8 h-8" />
      <h3 className="text-lg font-bold text-neutral-800">{t('valuation:form.locationSection', 'Location')}</h3>
    </div>

    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
        <svg className="h-5 w-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <input
        type="text"
        value={search.query}
        onChange={e => search.changeQuery(e.target.value)}
        onFocus={search.reopen}
        placeholder={t('valuation:form.locationPlaceholder')}
        className="block w-full pl-12 pr-12 py-4 text-base border-2 border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-neutral-50/50"
        autoComplete="off"
      />
      {search.isSearching && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Search results dropdown */}
      <AnimatePresence>
        {search.showResults && search.results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 w-full mt-2 bg-white border border-neutral-200 rounded-2xl shadow-xl max-h-72 overflow-y-auto"
          >
            {search.results.map((result) => (
              <button
                key={result.place_id}
                type="button"
                onClick={() => search.pick(result)}
                className="w-full text-left px-4 py-3 hover:bg-primary/5 border-b border-neutral-100 last:border-b-0 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
              >
                <div className="flex items-start gap-3">
                  <SoftIcon name="pin" className="w-6 h-6 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 line-clamp-2">{formatGeocodedPlace(result).primary}</p>
                    <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1">{formatGeocodedPlace(result).secondary || result.type?.replace('_', ' ')}</p>
                  </div>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    {city && country && (
      <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg">
        <SoftIcon name="check" className="w-5 h-5" />
        <span className="font-medium">{formatCityPlace(city, country).full}</span>
      </div>
    )}
  </div>
  );
};

export default LocationSearch;
