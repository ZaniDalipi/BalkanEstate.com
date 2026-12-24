import React from 'react';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { PricingT } from '../shared/pricingT';

/** The catalogue failed to load: the message and a reload. */
const PricingLoadError: React.FC<{ t: PricingT; message: string }> = ({ t, message }) => (
  <Animated variant="scaleIn">
    <div className="text-center py-20">
      <div className="bg-red-50 rounded-2xl p-8 max-w-md mx-auto">
        <p className="text-red-600 font-medium">{message}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-6 py-2.5 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors"
        >
          {t('common:tryAgain', 'Try Again')}
        </button>
      </div>
    </div>
  </Animated>
);

export default PricingLoadError;
