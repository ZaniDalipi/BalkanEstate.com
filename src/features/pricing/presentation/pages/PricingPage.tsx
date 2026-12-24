import React from 'react';
import Footer from '@/src/shared/components/layout/Footer';
import { PageTransition } from '@/src/shared/components/ui/Animations';
import { usePricingPage } from '../hooks/usePricingPage';
import PricingHeader from '../components/page/PricingHeader';
import PricingHero from '../components/page/PricingHero';
import PricingTabBar from '../components/page/PricingTabBar';
import PricingTabContent from '../components/page/PricingTabContent';
import TrustBadges from '../components/page/TrustBadges';
import LegalLinks from '../components/page/LegalLinks';
import CouponBanner from '../components/page/CouponBanner';
import ContactSales from '../components/page/ContactSales';
import PricingCheckout from '../components/page/PricingCheckout';

/** /pricing: subscription plans, listing promotions, special offers and agency featuring. */
const PricingPage: React.FC = () => {
  const p = usePricingPage();
  const { t } = p;
  return (
    <div className="min-h-screen bg-slate-50 pb-safe relative">
      <PricingHeader t={t} isRefetching={p.isRefetching} onBack={p.handleBack} />
      <PageTransition>
        <div className="max-w-7xl mx-auto px-4 py-8 sm:py-16">
          <PricingHero t={t} />
          <PricingTabBar t={t} activeTab={p.activeTab} onChange={p.setActiveTab} />
          <PricingTabContent p={p} />
          <TrustBadges t={t} />
          <LegalLinks t={t} onOpen={p.handleLegalNavigation} />
          <div className="mt-16 text-center">
            <CouponBanner t={t} />
            <ContactSales
              t={t}
              open={p.showContactOptions}
              onToggle={() => p.setShowContactOptions(!p.showContactOptions)}
              email={p.salesEmail}
              phone={p.salesPhone}
            />
          </div>
        </div>
      </PageTransition>
      <Footer />
      <PricingCheckout p={p} />
    </div>
  );
};

export default PricingPage;
