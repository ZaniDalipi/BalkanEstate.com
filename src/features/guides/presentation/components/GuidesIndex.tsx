import React from 'react';
import { useTranslation } from 'react-i18next';
import { SEO } from '@/src/shared/components/seo';
import { paths } from '@/src/app/router/paths';
import Footer from '@/src/shared/components/layout/Footer';
import { AdSlot } from '@/src/features/promo';
import { COUNTRY_GUIDES, GUIDES_LAST_UPDATED } from '../../data/countryGuides';
import { guidesIndexJsonLd } from '../../domain/guideSchema';
import GuideCard from './GuideCard';
import GuidesDisclaimer from './GuidesDisclaimer';

/** `/guides`: a card per country guide. */
const GuidesIndex: React.FC = () => {
  const { t } = useTranslation(['common']);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://balkanestateai.com';

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white">
      <SEO
        title={t('common:guides.seoTitle', 'Property Buying Guides - How to Buy Real Estate in the Balkans')}
        description={t('common:guides.seoDescription', 'How buying property works in 10 Balkan countries: foreign ownership rules, taxes, the legal process step by step, and the official registries to check.')}
        type="website"
        // Guides are written in English: one canonical English page rather
        // than ten language URLs with the same text.
        canonical={`/en${paths.guides()}`}
        alternates={false}
        jsonLd={guidesIndexJsonLd(COUNTRY_GUIDES, GUIDES_LAST_UPDATED, origin)}
      />

      <div className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 landscape:py-8">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 landscape:text-2xl">
            {t('common:guides.title', 'Property Buying Guides')}
          </h1>
          <p className="text-lg sm:text-xl text-primary-100 max-w-3xl">
            {t('common:guides.subtitle', 'How buying property works in each Balkan country: who can buy, what it costs in taxes, the legal steps, and which official registry to check.')}
          </p>
          <p className="mt-4 text-sm text-primary-200">
            {t('common:guides.lastUpdated', 'Last updated')}: <time dateTime={GUIDES_LAST_UPDATED}>{GUIDES_LAST_UPDATED}</time>
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COUNTRY_GUIDES.map((guide) => (
            <li key={guide.slug}>
              <GuideCard guide={guide} />
            </li>
          ))}
        </ul>

        <GuidesDisclaimer />
      </div>

      <AdSlot page="guides" placement="in-content" className="max-w-6xl mx-auto px-4 sm:px-6 my-6" showPlaceholder />

      <Footer />
    </div>
  );
};

export default GuidesIndex;
