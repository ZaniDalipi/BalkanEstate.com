import React, { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { findCountryGuide } from '../../data/countryGuides';
import GuidesIndex from '../components/GuidesIndex';
import CountryGuideView from '../components/CountryGuideView';

const NotFoundPage = lazy(() => import('@/src/shared/components/ui/not-found-2').then(m => ({ default: m.NotFound })));

/**
 * `/guides` — the index of country buying guides — and `/guides/:country`,
 * one guide per country. Each guide is its own page (and its own prerendered
 * HTML file) so it can be found, linked and cited on its own, instead of ten
 * guides competing on one long page.
 */
const BuyingGuidesPage: React.FC = () => {
  const { country } = useParams();
  if (country) {
    const guide = findCountryGuide(country);
    if (!guide) {
      return (
        <Suspense fallback={null}>
          <NotFoundPage />
        </Suspense>
      );
    }
    return <CountryGuideView guide={guide} />;
  }
  return <GuidesIndex />;
};

export default BuyingGuidesPage;
