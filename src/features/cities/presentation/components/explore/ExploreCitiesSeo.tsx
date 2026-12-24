import React from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import type { CityMarketData } from '@/src/shared/types';
import { SEO } from '@/src/shared/components/seo';

/** The page's meta tags and the ItemList schema of the first 15 cities shown. */
const ExploreCitiesSeo: React.FC<{ cityCount: number; countryCount: number; shown: CityMarketData[] }> = ({
  cityCount, countryCount, shown,
}) => {
  const { t } = useTranslation(['exploreCities']);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return (
    <>
      <SEO
        title={t('exploreCities:seo.title')}
        description={t('exploreCities:seo.description', { cityCount, countryCount })}
        canonical={`${origin}/explore-cities`}
        type="website"
      />
      {shown.length > 0 && (
        <Helmet>
          <script type="application/ld+json">
            {JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: t('exploreCities:seo.schemaName'),
              description: t('exploreCities:seo.schemaDescription', { count: shown.length }),
              numberOfItems: shown.length,
              itemListElement: shown.slice(0, 15).map((city, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: `${origin}/search?city=${encodeURIComponent(city.city)}&country=${encodeURIComponent(city.country)}`,
                name: `${city.city}, ${city.country} - Property Market`,
              })),
            })}
          </script>
        </Helmet>
      )}
    </>
  );
};

export default ExploreCitiesSeo;
