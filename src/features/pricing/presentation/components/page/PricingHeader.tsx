import React from 'react';
import { ArrowLeftIcon } from '@/constants';
import type { PricingT } from '../shared/pricingT';

/** The sticky top bar: back, the title and a spinner while the plans refresh. */
const PricingHeader: React.FC<{ t: PricingT; isRefetching: boolean; onBack: () => void }> = ({ t, isRefetching, onBack }) => (
  <div className="bg-white/80 backdrop-blur-md border-b border-gray-200/50 sticky top-0 z-10 relative">
    <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 sm:gap-2 text-gray-600 hover:text-gray-900 transition-colors p-1 -ml-1"
        >
          <ArrowLeftIcon className="w-5 h-5" />
          <span className="font-medium text-sm sm:text-base">{t('common:back', 'Back')}</span>
        </button>
        <div className="flex items-center gap-2">
          <h1 className="text-base sm:text-xl font-bold text-gray-900">{t('pricing:pageTitle', 'Pricing Plans')}</h1>
          {isRefetching && (
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" title="Updating..." />
          )}
        </div>
        <div className="w-16 sm:w-20" />
      </div>
    </div>
  </div>
);

export default PricingHeader;
