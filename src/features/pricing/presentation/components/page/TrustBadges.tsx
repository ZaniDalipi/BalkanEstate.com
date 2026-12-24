import React from 'react';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PricingT } from '../shared/pricingT';

const TrustBadges: React.FC<{ t: PricingT }> = ({ t }) => (
  <div className="mt-16 sm:mt-20">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-4xl mx-auto">
      <Animated variant="fadeInUp" delay={0} className="flex flex-col items-center text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-gray-100 hover-lift">
        <SoftIcon name="shield" className="w-14 h-14 mb-4" />
        <h4 className="font-bold text-gray-900">{t('pricing:benefits.moneyBack', 'Money-Back Guarantee')}</h4>
        <p className="text-sm text-gray-600 mt-1">{t('pricing:benefits.moneyBackDesc', '7 days for monthly, 30 days for yearly')}</p>
      </Animated>
      <Animated variant="fadeInUp" delay={100} className="flex flex-col items-center text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-gray-100 hover-lift">
        <SoftIcon name="chart" className="w-14 h-14 mb-4" />
        <h4 className="font-bold text-gray-900">{t('pricing:benefits.moreViews', 'More Views')}</h4>
        <p className="text-sm text-gray-600 mt-1">{t('pricing:benefits.moreViewsDesc', 'Premium listings get more exposure')}</p>
      </Animated>
      <Animated variant="fadeInUp" delay={200} className="flex flex-col items-center text-center p-6 rounded-2xl bg-white/50 backdrop-blur-sm border border-gray-100 hover-lift">
        <h4 className="font-bold text-gray-900">{t('pricing:benefits.instantActivation', 'Instant Activation')}</h4>
        <p className="text-sm text-gray-600 mt-1">{t('pricing:benefits.instantActivationDesc', 'Start selling immediately')}</p>
      </Animated>
    </div>
  </div>
);

export default TrustBadges;
