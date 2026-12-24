import React, { useCallback, useMemo, useState } from 'react';
import type { CityMarketData } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import Footer from '@/src/shared/components/layout/Footer';
import ExploreCitiesHeroBanner from '../components/explore/ExploreCitiesHeroBanner';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { citiesInCountry, countriesOf, exploreTotals, latestUpdate } from '../../domain/exploreCities';
import { useExploreCities } from '../hooks/useCityQueries';
import { useSavedCities } from '../hooks/useSavedCities';
import { useSelectedCountry } from '../hooks/useSelectedCountry';
import { useOpenCitySearch } from '../hooks/useOpenCitySearch';
import ExploreCitiesTabs, { type ExploreCitiesTab } from '../components/ExploreCitiesTabs';
import ExploreCitiesSeo from '../components/explore/ExploreCitiesSeo';
import MarketIntelligenceCard from '../components/explore/MarketIntelligenceCard';
import { AllCitiesPanel, SavedPlacesPanel } from '../components/explore/ExploreCitiesPanels';
import { ExploreCitiesEmpty, ExploreCitiesLoadError, ExploreCitiesSkeleton } from '../components/explore/ExploreCitiesStates';

const EMPTY: CityMarketData[] = [];

/**
 * /explore-cities — every city the API returns (never padded with placeholder
 * figures), filterable by country, with the reader's followed cities in a tab.
 */
const CityRecommendations: React.FC = () => {
  const { state } = useAppContext();
  const query = useExploreCities();
  const cities = query.data ?? EMPTY;
  const [activeTab, setActiveTab] = useState<ExploreCitiesTab>('all');
  const [selectedCountry, setSelectedCountry] = useSelectedCountry();
  const { openCity } = useOpenCitySearch();

  const isSignedIn = Boolean(state.isAuthenticated && state.currentUser);
  const saved = useSavedCities(isSignedIn);

  const shown = useMemo(() => citiesInCountry(cities, selectedCountry), [cities, selectedCountry]);
  const lastFetchedAt = useMemo(() => latestUpdate(cities), [cities]);

  const onToggleSave = useCallback((city: CityMarketData) => saved.toggle(city.city, city.country), [saved]);
  const onOpen = useCallback((city: CityMarketData) => navigate(paths.cityDashboard(city.city, city.country)), []);
  const onViewListings = useCallback((e: React.MouseEvent, city: CityMarketData) => {
    e.stopPropagation();
    void openCity(city);
  }, [openCity]);
  const onOpenEmailSettings = useCallback(() => navigate(paths.account('notifications')), []);

  if (query.isLoading) return <ExploreCitiesSkeleton />;
  if (query.isError && cities.length === 0) return <ExploreCitiesLoadError onRetry={() => { void query.refetch(); }} />;
  if (cities.length === 0) return <ExploreCitiesEmpty />;

  const countries = countriesOf(cities);
  const { totalListings, avgGrowth } = exploreTotals(cities);
  const actions = { onToggleSave, onOpen, onViewListings };

  return (
    <div className="min-h-screen bg-gray-50 relative">
      <ExploreCitiesSeo cityCount={cities.length} countryCount={countries.length} shown={shown} />
      <ExploreCitiesHeroBanner
        totalCities={cities.length}
        totalCountries={countries.length}
        totalListings={totalListings}
        avgGrowth={avgGrowth}
        selectedCountry={selectedCountry}
        countries={countries}
        onCountryChange={setSelectedCountry}
      />

      <div className="p-4 sm:p-8 relative z-10">
        <div className="max-w-7xl mx-auto">
          <MarketIntelligenceCard lastFetchedAt={lastFetchedAt} />
          <ExploreCitiesTabs active={activeTab} savedCount={saved.savedCities.length} onChange={setActiveTab} />
          {activeTab === 'all' ? (
            <AllCitiesPanel cities={shown} selectedCountry={selectedCountry} saved={saved} isSignedIn={isSignedIn} {...actions} />
          ) : (
            <SavedPlacesPanel
              allCities={cities}
              saved={saved}
              isSignedIn={isSignedIn}
              onOpenEmailSettings={onOpenEmailSettings}
              {...actions}
            />
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default CityRecommendations;
