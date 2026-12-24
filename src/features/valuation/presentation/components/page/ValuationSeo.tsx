import React from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { SEO } from '@/src/shared/components/seo';

const COUNTRIES = ['Albania', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Greece', 'Kosovo', 'Montenegro', 'North Macedonia', 'Romania', 'Serbia'];

/** Search metadata. Claims only what the estimate actually does. */
export const ValuationSeo: React.FC = () => {
  const { t } = useTranslation('valuation');
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://balkanestateai.com';
  const description = t('v2.marketing.seoDescription', 'Free automated property estimate for homes and building land in 10 Balkan countries, based on comparable properties nearby. Shows the evidence behind every figure and says when there is not enough data.');
  return (
    <>
      <SEO title={t('v2.marketing.seoTitle', 'Free Property Value Estimate - Balkan Homes and Land')} description={description} canonical={`${origin}/valuation`} type="website" />
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: 'Property value estimate',
            description,
            provider: { '@type': 'Organization', name: 'BalkanEstateAI', url: origin },
            serviceType: 'Automated property value estimate',
            areaServed: COUNTRIES.map((name) => ({ '@type': 'Country', name })),
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR', description: 'Free estimate' },
          })}
        </script>
      </Helmet>
    </>
  );
};
