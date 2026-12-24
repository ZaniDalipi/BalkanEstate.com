import React from 'react';
import { replacePlaceholders, translateAndReplacePlaceholders } from '@/src/shared/utils/featurePlaceholders';
import { Animated } from '@/src/shared/components/ui/Animations';
import { CheckIcon } from '@/src/shared/icons';
import { formatLimit } from '../../../domain/pricingFormat';
import { discounted } from '../../../domain/gameDiscount';
import PlanPrice from './PlanPrice';
import type { ProPlanStyle } from './proPlanStyles';
import type { Product } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

interface Props {
  t: PricingT;
  product: Product;
  style: ProPlanStyle;
  /** '/year' or '/month', and the translated suffix of the button. */
  period: string;
  periodLabel: string;
  listingsLabel: string;
  discountPercent: number;
  isActive: boolean;
  isDisabled: boolean;
  onSelect: (product: Product) => void;
  /** The "most popular" badge above the card. */
  badge?: React.ReactNode;
  /** A line under the price ("save x% vs monthly"). */
  note?: React.ReactNode;
}

/** A Pro subscription card: price, the two key limits, features and the button. */
const ProPlanCard: React.FC<Props> = ({
  t, product, style, period, periodLabel, listingsLabel, discountPercent, isActive, isDisabled, onSelect, badge, note,
}) => (
  <Animated variant="fadeInUp" delay={style.delay} className={`${style.wrapper} ${isDisabled && !isActive ? 'opacity-40 blur-[1px] pointer-events-none select-none' : ''}`}>
    {badge}
    <div className={style.card}>
      <div className="text-center pt-2">
        <h3 className="text-2xl font-bold text-gray-900">{product.name}</h3>
        <p className="mt-2 text-sm text-gray-600">{replacePlaceholders(product.description || style.fallbackDescription, product)}</p>
        <PlanPrice price={product.price} percent={discountPercent} period={period} t={t} />
        {note}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className={style.metricBox}>
          <p className={style.metricValue}>{formatLimit(product.listingsLimit)}</p>
          <p className="text-xs text-gray-600">{listingsLabel}</p>
        </div>
        <div className={style.metricBox}>
          <p className={style.metricValue}>{formatLimit(product.promotionCoupons)}</p>
          <p className="text-xs text-gray-600">{t('pricing:metrics.promoCouponsMonth', 'Promo Coupons/Mo')}</p>
        </div>
      </div>

      <ul className="mt-6 space-y-3 flex-grow">
        {(product.features && product.features.length > 0 ? product.features : style.fallbackFeatures).map((feature, index) => (
          <li key={index} className="flex items-start gap-3">
            <div className={style.checkCircle}>
              <CheckIcon className={style.checkIcon} />
            </div>
            <span className="text-sm text-gray-700">{translateAndReplacePlaceholders(feature, product, t)}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={() => !isDisabled && onSelect(product)}
        disabled={isDisabled}
        className={`w-full mt-8 py-4 rounded-xl font-bold transition-all duration-300 text-base ${isDisabled ? style.buttonDisabled : style.button}`}
      >
        {isActive
          ? t('pricing:buttons.currentPlan', 'Current Plan')
          : <>{t('pricing:buttons.getStarted', 'Get Started')} - €{discounted(product.price, discountPercent)}{periodLabel}</>
        }
      </button>
    </div>
  </Animated>
);

export default ProPlanCard;
