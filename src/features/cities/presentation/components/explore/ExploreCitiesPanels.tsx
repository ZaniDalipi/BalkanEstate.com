import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { ALL_COUNTRIES } from '../../../domain/exploreCities';
import { savedCityKey } from '../../../data/savedCitiesApi';
import type { UseSavedCitiesResult } from '../../hooks/useSavedCities';
import CityMarketCard from '../CityMarketCard';
import SavedCitiesPanel from '../SavedCitiesPanel';

interface CityActions {
  onToggleSave: (city: CityMarketData) => void;
  onOpen: (city: CityMarketData) => void;
  onViewListings: (event: React.MouseEvent, city: CityMarketData) => void;
}

interface AllProps extends CityActions {
  cities: CityMarketData[];
  selectedCountry: string;
  saved: UseSavedCitiesResult;
  isSignedIn: boolean;
}

/** The "All cities" tab: every city (or one country's) as a market card. */
export const AllCitiesPanel: React.FC<AllProps> = ({ cities, selectedCountry, saved, isSignedIn, ...actions }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div id="explore-cities-panel-all" role="tabpanel" aria-labelledby="explore-cities-tab-all">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          {selectedCountry === ALL_COUNTRIES
            ? t('cards.allCitiesTitle', 'All Cities')
            : t('cards.countryTitle', { country: selectedCountry })}
        </h2>
        <p className="text-slate-600">{t('cards.subtitle', { count: cities.length })}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {cities.map(city => (
          <CityMarketCard
            key={city._id}
            city={city}
            isSaved={saved.isSaved(city.city, city.country)}
            canSave={isSignedIn}
            isSavePending={saved.pendingKey === savedCityKey(city.city, city.country)}
            {...actions}
          />
        ))}
      </div>
    </div>
  );
};

interface SavedProps extends CityActions {
  allCities: CityMarketData[];
  saved: UseSavedCitiesResult;
  isSignedIn: boolean;
  onOpenEmailSettings: () => void;
}

/** The "Saved places" tab: the cities the reader follows. */
export const SavedPlacesPanel: React.FC<SavedProps> = ({ allCities, saved, isSignedIn, ...rest }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div id="explore-cities-panel-saved" role="tabpanel" aria-labelledby="explore-cities-tab-saved">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{t('saved.title', 'Saved places')}</h2>
        <p className="text-slate-600">
          {t('saved.subtitle', 'The cities you follow. We email you when their market moves.')}
        </p>
      </div>
      <SavedCitiesPanel
        savedCities={saved.savedCities}
        allCities={allCities}
        isSignedIn={isSignedIn}
        isLoading={saved.isLoading}
        hasError={saved.error === 'load'}
        pendingKey={saved.pendingKey}
        {...rest}
      />
    </div>
  );
};
