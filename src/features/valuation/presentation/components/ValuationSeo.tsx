import React from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { SEO } from '@/src/components/seo';

/** The valuation page's meta tags and its Service schema (rich snippets). */
const ValuationSeo: React.FC = () => {
  const { t } = useTranslation(['valuation']);
  return (
    <>
      {/* SEO Meta Tags */}
      <SEO
        title={t('valuation:seo.title', 'Free AI Property Valuation - Instant Balkan Property Estimate')}
        description={t('valuation:seo.description', 'Get a free AI-powered property valuation for any Balkan property. Instant price estimates for apartments, houses, and villas in Montenegro, Albania, Serbia, and 8 more countries.')}
        canonical={`${typeof window !== 'undefined' ? window.location.origin : ''}/valuation`}
        type="website"
      />

      {/* Service Schema for rich snippets */}
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: 'AI Property Valuation',
            description: 'Free AI-powered property valuation for Balkan real estate. Get instant price estimates based on comparable sales, location data, and market trends.',
            provider: {
              '@type': 'Organization',
              name: 'BalkanEstateAI',
              url: typeof window !== 'undefined' ? window.location.origin : 'https://balkanestateai.com',
            },
            serviceType: 'Property Valuation',
            areaServed: [
              { '@type': 'Country', name: 'Montenegro' },
              { '@type': 'Country', name: 'Albania' },
              { '@type': 'Country', name: 'Serbia' },
              { '@type': 'Country', name: 'Kosovo' },
              { '@type': 'Country', name: 'North Macedonia' },
              { '@type': 'Country', name: 'Croatia' },
              { '@type': 'Country', name: 'Bosnia and Herzegovina' },
              { '@type': 'Country', name: 'Bulgaria' },
              { '@type': 'Country', name: 'Romania' },
              { '@type': 'Country', name: 'Greece' },
            ],
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'EUR',
              description: 'Free property valuation',
            },
          })}
        </script>
      </Helmet>
    </>
  );
};

export default ValuationSeo;
