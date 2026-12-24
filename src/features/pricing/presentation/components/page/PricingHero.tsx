import React from 'react';
import { Animated, SlideIn } from '@/src/shared/components/ui/Animations';
import type { PricingT } from '../shared/pricingT';

const PricingHero: React.FC<{ t: PricingT }> = ({ t }) => (
  <div className="text-center mb-8 sm:mb-12">
    <SlideIn direction="down" duration="normal">
      <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-4">
        <span>{t('pricing:simpleTransparent', 'Simple, transparent pricing')}</span>
      </div>
    </SlideIn>
    <Animated variant="fadeInUp" delay={100}>
      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight">
        {t('pricing:title', 'Choose Your Plan')}
      </h2>
    </Animated>
    <Animated variant="fadeInUp" delay={200}>
      <p className="mt-4 text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
        {t('pricing:subtitle', 'Get your property in front of thousands of potential buyers with our flexible pricing options.')}
      </p>
    </Animated>
  </div>
);

export default PricingHero;
