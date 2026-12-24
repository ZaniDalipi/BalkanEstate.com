import React from 'react';
import { useTranslation } from 'react-i18next';
import { SEO } from '@/src/shared/components/seo';
import Footer from '@/src/shared/components/layout/Footer';
import { AdSlot } from '@/src/features/promo';
import { AppLink } from '@/src/app/router/AppLink';
import { paths } from '@/src/app/router/paths';
import { COUNTRY_GUIDES, GUIDES_LAST_UPDATED, type CountryGuide } from '../../data/countryGuides';
import { guideArticleJsonLd, guideDescription } from '../../domain/guideSchema';
import CountryGuideArticle from './CountryGuideArticle';
import GuidesDisclaimer from './GuidesDisclaimer';

/** `/guides/:country`: one guide, with links to the others. */
const CountryGuideView: React.FC<{ guide: CountryGuide }> = ({ guide }) => {
  const { t } = useTranslation(['common']);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://balkanestateai.com';
  const title = t('common:guides.howToBuy', 'How to Buy Property in {{country}}', { country: guide.country });

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white">
      <SEO
        title={`${title} — ${t('common:guides.seoGuideSuffix', 'Buyer\'s Guide')}`}
        description={guideDescription(title, guide)}
        type="article"
        canonical={`/en${paths.guide(guide.slug)}`}
        alternates={false}
        jsonLd={guideArticleJsonLd(guide, title, GUIDES_LAST_UPDATED, origin)}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
        <nav aria-label={t('common:breadcrumb', 'Breadcrumb')} className="text-sm text-neutral-500">
          <AppLink to={paths.guides()} className="hover:text-primary-700">
            {t('common:guides.title', 'Property Buying Guides')}
          </AppLink>
          <span aria-hidden="true"> / </span>
          <span className="text-neutral-800">{guide.country}</span>
        </nav>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <CountryGuideArticle guide={guide} headingLevel={1} />
        <GuidesDisclaimer />
      </div>

      <AdSlot page="guides" placement="in-content" className="max-w-4xl mx-auto px-4 sm:px-6 my-6" showPlaceholder />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
        <h2 className="text-lg font-semibold text-neutral-900 mb-3">
          {t('common:guides.otherGuides', 'Guides for other countries')}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {COUNTRY_GUIDES.filter((g) => g.slug !== guide.slug).map((g) => (
            <li key={g.slug}>
              <AppLink
                to={paths.guide(g.slug)}
                className="inline-block px-3 py-1.5 rounded-full text-sm bg-neutral-100 hover:bg-primary-50 hover:text-primary-700"
              >
                <span aria-hidden="true">{g.flag}</span> {g.country}
              </AppLink>
            </li>
          ))}
        </ul>
      </div>

      <Footer />
    </div>
  );
};

export default CountryGuideView;
