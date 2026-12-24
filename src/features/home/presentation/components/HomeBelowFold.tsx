import React, { lazy, Suspense } from 'react';
import type { Property } from '@/src/shared/types';
import { SideRailAds, AdSlot } from '@/src/features/promo';

// Below-the-fold sections load lazily, keeping them out of the first bundle.
const StackedCards = lazy(() => import('@/src/features/home/presentation/components/effects/glass-cards').then(m => ({ default: m.StackedCards })));
const HomeSpecialOffersSection = lazy(() => import('./HomeSpecialOffersSection'));
const TopAgentsSection = lazy(() => import('./TopAgentsSection'));
const TopAgenciesSection = lazy(() => import('./TopAgenciesSection'));
const CategoriesSection = lazy(() => import('./CategoriesSection'));
const PopularCitiesSection = lazy(() => import('./PopularCitiesSection'));
const BalkanVillaDestinationsSection = lazy(() => import('./BalkanVillaDestinationsSection'));
const HowItWorksSection = lazy(() => import('./HowItWorksSection'));
const CTASection = lazy(() => import('./CTASection'));
const NewsSection = lazy(() => import('./NewsSection'));
const TestimonialsSection = lazy(() => import('./TestimonialsSection'));
const HomeResidencesSection = lazy(() => import('./residences/HomeResidencesSection'));
const HomeBusinessesSection = lazy(() => import('./businesses/HomeBusinessesSection'));
const HomeProfessionalsSection = lazy(() => import('./businesses/HomeProfessionalsSection'));

export const SectionFallback = () => (
  <div className="py-16 flex justify-center">
    <div className="w-8 h-8 border-2 border-slate-200 border-t-slate-500 rounded-full animate-spin" />
  </div>
);

/** One lazily loaded section, skipped by the browser's render until it nears the screen. */
const BelowFold: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="content-below-fold">
    <Suspense fallback={<SectionFallback />}>{children}</Suspense>
  </div>
);

interface HomeBelowFoldProps {
  featuredProperties: Property[];
  showSignupCta: boolean;
  onNavigate: (path: string) => void;
  onPropertyClick: (property: Property) => void;
  onCategoryClick: (propertyType: string, listingType?: string) => void;
  onSignup: () => void;
}

/** Everything under the events strip, in page order. */
const HomeBelowFold: React.FC<HomeBelowFoldProps> = ({
  featuredProperties, showSignupCta, onNavigate, onPropertyClick, onCategoryClick, onSignup,
}) => (
  <>
    <BelowFold>
      <StackedCards properties={featuredProperties} onPropertyClick={onPropertyClick} onViewAll={() => onNavigate('/search')} />
    </BelowFold>

    {/* Just below the featured listings: new residences (a scroll stack),
        the business directory and its featured professionals. */}
    <BelowFold><HomeResidencesSection /></BelowFold>
    <BelowFold><HomeBusinessesSection /></BelowFold>
    <BelowFold><HomeProfessionalsSection /></BelowFold>
    <BelowFold><HomeSpecialOffersSection onNavigate={onNavigate} /></BelowFold>

    <div className="content-below-fold">
      <SideRailAds page="home">
        <Suspense fallback={<SectionFallback />}><TopAgentsSection /></Suspense>
      </SideRailAds>
    </div>
    <div className="content-below-fold">
      <SideRailAds page="home">
        <Suspense fallback={<SectionFallback />}><TopAgenciesSection /></Suspense>
      </SideRailAds>
    </div>

    {/* A second banner partway down the page. It matters most on phones and
        tablets, which are never wide enough for the side rails above and
        would otherwise carry a single ad across the whole home page — but it
        is in the flow, so every width gets it. */}
    <AdSlot page="home" placement="in-content" index={1} className="w-full px-3 sm:px-4 lg:px-6 my-6" />

    <BelowFold><CategoriesSection onCategoryClick={onCategoryClick} onNavigate={onNavigate} /></BelowFold>
    <BelowFold><BalkanVillaDestinationsSection onNavigate={onNavigate} /></BelowFold>
    <BelowFold><PopularCitiesSection onNavigate={onNavigate} /></BelowFold>
    <BelowFold><NewsSection /></BelowFold>
    <BelowFold><HowItWorksSection onLearnMore={() => onNavigate('/how-it-works')} /></BelowFold>
    <BelowFold><TestimonialsSection /></BelowFold>

    {showSignupCta && (
      <BelowFold><CTASection onListProperty={onSignup} onJoinAsAgent={onSignup} /></BelowFold>
    )}
  </>
);

export default HomeBelowFold;
