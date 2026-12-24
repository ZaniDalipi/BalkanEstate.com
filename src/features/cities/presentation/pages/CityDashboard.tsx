import React from 'react';
import { useTranslation } from 'react-i18next';
import { isNotFoundError } from '@/src/infrastructure/api';
import Footer from '@/src/shared/components/layout/Footer';
import { SEO } from '@/src/shared/components/seo';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { cityFigures } from '../../domain/cityMetrics';
import { useCityDashboard } from '../hooks/useCityDashboard';
import { useOpenCitySearch } from '../hooks/useOpenCitySearch';
import PriceHistorySection from '../components/price-history/PriceHistorySection';
import EconomicIndicatorsPanel from '../components/EconomicIndicatorsPanel';
import NeighbourhoodExplorer from '../components/neighbourhoods/NeighbourhoodExplorer';
import CityHero from '../components/dashboard/CityHero';
import MarketHealthCard from '../components/dashboard/MarketHealthCard';
import KeyFigures from '../components/dashboard/KeyFigures';
import MarketScoreCards from '../components/dashboard/MarketScoreCards';
import CityHighlights from '../components/dashboard/CityHighlights';
import { BudgetTiersCard, PriceEstimatorCard, RentalIncomeCard } from '../components/dashboard/CostCards';
import { CountryComparison, OtherCities } from '../components/dashboard/CountryCities';
import { DashboardActions, DebugPanel, SourcesCard } from '../components/dashboard/DashboardFooterParts';
import { CityNotFound, DashboardSkeleton, DataSourcesBanner, SectionDivider } from '../components/dashboard/DashboardStates';

const isDev = import.meta.env?.DEV ?? false;

const backToExplore = () => navigate(paths.exploreCities());

/** /explore-cities/:city/:country — one city's market, neighbourhoods and costs. */
const CityDashboard: React.FC = () => {
  const { t } = useTranslation(['exploreCities']);
  const data = useCityDashboard();
  const { openCity, openNeighbourhood } = useOpenCitySearch();
  const { data: city, isLoading, error } = data.market;

  if (isLoading) return <DashboardSkeleton />;
  if (error || !city) return <CityNotFound onBack={backToExplore} />;

  const figures = cityFigures(city);
  const { official, history, countryCities } = data;

  return (
    <div className="min-h-screen bg-gray-50">
      <SEO
        title={t('dashboard.seoTitle', '{{city}}, {{country}} - Real Estate Market Dashboard', { city: city.city, country: city.country })}
        // Only sourced figures in the snippet: the price per m² and the live
        // listing count. Trend and yield are AI estimates and must not be
        // quoted as facts.
        description={t('dashboard.seoDescriptionSourced', 'Property in {{city}}, {{country}}: average asking price around €{{price}}/m², {{count}} live listings, price history, districts and local amenities.', { city: city.city, country: city.country, price: figures.avgPrice.toLocaleString(), count: city.listingsCount ?? 0 })}
        canonical={`${typeof window !== 'undefined' ? window.location.origin : ''}/explore-cities/${encodeURIComponent(city.city)}/${encodeURIComponent(city.country)}`}
        type="website"
        // A city page with (almost) no listings is mostly estimates — keep it
        // out of the index until there is something real to show.
        noindex={(city.listingsCount ?? 0) < 3}
      />

      <CityHero
        city={city}
        wikiImages={data.cityImages?.images ?? []}
        wikiFallbackUrl={data.cityImages?.fallbackUrl}
        onBack={backToExplore}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 mt-6 relative z-10 pb-12">
        <DataSourcesBanner />
        <SectionDivider kind="ai" />
        <MarketHealthCard figures={figures} />
        <KeyFigures city={city} figures={figures} official={official} />
        <MarketScoreCards cityName={city.city} figures={figures} />
        <CityHighlights city={city} />

        <SectionDivider kind="official" />
        <PriceHistorySection
          city={city.city}
          data={history.data}
          isLoading={history.isLoading}
          isError={history.isError}
          isNotFound={isNotFoundError(history.error)}
          isRetrying={history.isFetching}
          onRetry={() => { void history.refetch(); }}
        />
        {data.economicData && (
          <div className="mb-8 ring-1 ring-blue-100 rounded-xl">
            <EconomicIndicatorsPanel data={data.economicData} />
          </div>
        )}

        <SectionDivider kind="ai" />
        <NeighbourhoodExplorer
          cityName={city.city}
          data={data.suburbs.data}
          isLoading={data.suburbs.isLoading}
          isError={!!data.suburbs.error}
          geoData={data.cityGeoData}
          officialAvgPrice={official.latestPrice}
          onViewListings={(suburb) => openNeighbourhood(suburb, city)}
          city={data.params?.city}
          country={data.params?.country}
        />
        <PriceEstimatorCard cityName={city.city} avgPrice={figures.avgPrice} />
        <BudgetTiersCard cityName={city.city} avgPrice={figures.avgPrice} />
        <RentalIncomeCard cityName={city.city} rentalYield={figures.rentalYield} />
        {countryCities && countryCities.length > 1 && <CountryComparison city={city} countryCities={countryCities} />}
        {countryCities && <OtherCities city={city} countryCities={countryCities} />}
        <SourcesCard city={city} bisSourceUrl={official.sourceUrl} historyUpdated={history.data?.lastUpdated} />
        {isDev && <DebugPanel city={city} healthScore={figures.healthScore} />}
        <DashboardActions cityName={city.city} onViewListings={() => { void openCity(city); }} onBack={backToExplore} />
      </div>

      <Footer />
    </div>
  );
};

export default CityDashboard;
