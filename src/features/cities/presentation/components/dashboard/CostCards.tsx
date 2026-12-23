import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import {
  APARTMENT_SIZES, BUDGET_TIERS, RENTAL_INVESTMENTS, budgetArea, budgetHomeKind, rentalIncome,
} from '../../../domain/cityMetrics';

const Card: React.FC<{ icon: React.ComponentProps<typeof SoftIcon>['name']; title: string; description: string; children: React.ReactNode }> = ({
  icon, title, description, children,
}) => (
  <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6 mb-8">
    <h3 className="text-lg font-bold text-neutral-900 mb-2 flex items-center gap-2">
      <SoftIcon name={icon} className="w-6 h-6 flex-shrink-0" />
      {title}
    </h3>
    <p className="text-sm text-neutral-500 mb-5">{description}</p>
    {children}
  </div>
);

/** What typical apartment sizes cost at the city's price per m². */
export const PriceEstimatorCard: React.FC<{ cityName: string; avgPrice: number }> = ({ cityName, avgPrice }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <Card
      icon="cash"
      title={t('dashboard.priceEstimator', 'Price Estimator')}
      description={t('dashboard.priceEstimatorDesc', 'Estimated property prices based on average €{{price}}/m² in {{city}}', { price: avgPrice.toLocaleString(), city: cityName })}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {APARTMENT_SIZES.map(({ size, labelKey, labelDefault, desc }) => (
          <div key={size} className="p-4 bg-gradient-to-b from-neutral-50 to-white rounded-xl border border-neutral-100 text-center">
            <span className="text-xs font-medium text-neutral-500 block mb-1">{t(labelKey, labelDefault)}</span>
            <span className="text-lg sm:text-xl font-bold text-neutral-900 block">€{Math.round(avgPrice * size).toLocaleString()}</span>
            <span className="text-xs text-neutral-400">{desc}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

/** The area four budgets buy. */
export const BudgetTiersCard: React.FC<{ cityName: string; avgPrice: number }> = ({ cityName, avgPrice }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <Card
      icon="houses"
      title={t('dashboard.whatYouCanBuy', 'What Your Budget Gets You')}
      description={t('dashboard.whatYouCanBuyDesc', 'Approximate property sizes for different budgets in {{city}}', { city: cityName })}
    >
      <div className="space-y-3">
        {BUDGET_TIERS.map(({ budget, color, bg, text }) => {
          const { sqm, barWidth } = budgetArea(budget, avgPrice);
          const kind = budgetHomeKind(sqm);
          return (
            <div key={budget} className={`p-4 ${bg} rounded-xl`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-bold ${text}`}>€{budget.toLocaleString()}</span>
                <span className="text-sm font-bold text-neutral-800">{sqm} m²</span>
              </div>
              <div className="w-full h-2 bg-white/60 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${barWidth}%` }} />
              </div>
              <p className="text-xs text-neutral-500 mt-1.5">{t(kind.key, kind.fallback)}</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

/** Annual and monthly rent from three investment sizes at the city's yield. */
export const RentalIncomeCard: React.FC<{ cityName: string; rentalYield: number }> = ({ cityName, rentalYield }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <Card
      icon="moneybag"
      title={t('dashboard.rentalIncome', 'Rental Income Projections')}
      description={t('dashboard.rentalIncomeDesc', 'Estimated rental income based on {{yield}}% annual yield in {{city}}', { yield: rentalYield, city: cityName })}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {RENTAL_INVESTMENTS.map(({ value, label }) => {
          const { annual, monthly } = rentalIncome(value, rentalYield);
          return (
            <div key={value} className="p-4 bg-amber-50 rounded-xl border border-amber-100">
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide block mb-3">
                {t('dashboard.investmentOf', '{{label}} Investment', { label })}
              </span>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-500">{t('dashboard.annualIncome', 'Annual')}</span>
                  <span className="text-base font-bold text-neutral-900">€{annual.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-500">{t('dashboard.monthlyIncome', 'Monthly')}</span>
                  <span className="text-base font-bold text-green-600">€{monthly.toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
