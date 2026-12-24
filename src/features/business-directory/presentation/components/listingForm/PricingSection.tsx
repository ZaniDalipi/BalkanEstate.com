import React from 'react';
import { useTranslation } from 'react-i18next';
import { PAYMENT_METHODS, PRICE_RANGES, type PriceRange } from '@/src/shared/types/businessListing.types';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { ListingFields } from '../../hooks/useListingFields';
import { SECTION_CARD, SECTION_TITLE } from './formStyles';

/** Price range and the payment methods accepted. */
const PricingSection: React.FC<{ fields: ListingFields }> = ({ fields }) => {
  const { t } = useTranslation('businessDirectory');
  const { priceRange, paymentMethods } = fields.formData;
  return (
    <Animated variant="fadeInUp" delay={240}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.pricing', 'Pricing & Payment')}</h2>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">{t('form.fields.priceRange', 'Price Range')}</label>
          <div className="flex gap-2">
            {PRICE_RANGES.map(range => (
              <button
                key={range}
                type="button"
                onClick={() => fields.setPriceRange(range as PriceRange)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold border-2 transition-all duration-200 ${
                  priceRange === range
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                    : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
          <p className="text-xs text-neutral-400 mt-1.5">{t('form.priceRangeHint', '$ = Budget  |  $$ = Mid-range  |  $$$ = Premium')}</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">{t('form.fields.paymentMethods', 'Payment Methods Accepted')}</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PAYMENT_METHODS.map(method => {
              const on = !!paymentMethods?.includes(method);
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => fields.togglePaymentMethod(method)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium border transition-all duration-200 ${
                    on ? 'border-primary bg-primary/5 text-primary' : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  <span className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${on ? 'border-primary bg-primary' : 'border-neutral-300'}`}>
                    {on && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                  {t(`paymentMethods.${method}`, method.replace('_', ' '))}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Animated>
  );
};

export default PricingSection;
