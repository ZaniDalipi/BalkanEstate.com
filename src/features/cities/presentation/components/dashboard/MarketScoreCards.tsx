import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { changeColor, changeIcon, demandBand, investmentBand, signed, type Band, type CityFigures } from '../../../domain/cityMetrics';

const ActivityRow: React.FC<{ icon: React.ComponentProps<typeof SoftIcon>['name']; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
    <div className="flex items-center gap-3">
      <SoftIcon name={icon} className="w-6 h-6 flex-shrink-0" />
      <span className="text-sm font-medium text-neutral-700">{label}</span>
    </div>
    {children}
  </div>
);

const ScoreBar: React.FC<{ label: React.ReactNode; score: number; band: Band }> = ({ label, score, band }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-neutral-700 flex items-center gap-2">{label}</span>
        <span className={`text-sm font-bold ${band.color} px-3 py-1 rounded-full bg-white border border-current/15`}>
          {t(band.labelKey, band.labelDefault)}
        </span>
      </div>
      <div className="w-full h-3 bg-neutral-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${band.barColor} transition-all duration-700`} style={{ width: `${score}%` }} />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-neutral-400">0</span>
        <span className="text-xs font-semibold text-neutral-600">{score}/100</span>
        <span className="text-xs text-neutral-400">100</span>
      </div>
    </div>
  );
};

/** Market activity (listings, sales, days on market, monthly change) and the demand / investment scores. */
const MarketScoreCards: React.FC<{ cityName: string; figures: CityFigures }> = ({ cityName, figures }) => {
  const { t } = useTranslation(['exploreCities']);
  const demand = demandBand(figures.demandScore);
  const investment = investmentBand(figures.investmentScore);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6">
        <h3 className="text-lg font-bold text-neutral-900 mb-4 flex items-center gap-2">
          <SoftIcon name="calendar" className="w-6 h-6 flex-shrink-0" />
          {t('dashboard.marketActivity', 'Market Activity')}
        </h3>
        <div className="space-y-4">
          <ActivityRow icon="home" label={t('dashboard.activeListings', 'Active Listings')}>
            <span className="text-lg font-bold text-neutral-900">{figures.listingsCount.toLocaleString()}</span>
          </ActivityRow>
          <ActivityRow icon="chart" label={t('dashboard.soldLastMonth', 'Sold Last Month')}>
            <span className="text-lg font-bold text-neutral-900">{figures.soldLastMonth.toLocaleString()}</span>
          </ActivityRow>
          <ActivityRow icon="calendar" label={t('cityCard.daysOnMarket')}>
            <span className="text-lg font-bold text-neutral-900">{figures.daysOnMarket} {t('cityCard.daysUnit')}</span>
          </ActivityRow>
          <ActivityRow icon={changeIcon(figures.momGrowth)} label={t('dashboard.momGrowth', 'Monthly Price Change')}>
            <span className={`text-lg font-bold ${changeColor(figures.momGrowth)}`}>{signed(figures.momGrowth)}%</span>
          </ActivityRow>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6">
        <h3 className="text-lg font-bold text-neutral-900 mb-4 flex items-center gap-2">
          {t('dashboard.investmentOverview', 'Investment Overview')}
        </h3>
        <div className="space-y-6">
          <ScoreBar
            label={<><SoftIcon name="flame" className="w-5 h-5 flex-shrink-0" />{t('cityCard.demand')}</>}
            score={figures.demandScore}
            band={demand}
          />
          <ScoreBar label={t('cityCard.investment')} score={figures.investmentScore} band={investment} />
          <div className="p-4 bg-blue-50 rounded-xl border border-violet-100">
            <p className="text-sm text-slate-700">
              <span className="font-semibold">{cityName}</span>{' '}
              {t('dashboard.investmentSummary', 'has a {{demand}} demand market with {{investment}} investment potential and {{yield}}% rental yield.', {
                demand: t(demand.labelKey, demand.labelDefault).toLowerCase(),
                investment: t(investment.labelKey, investment.labelDefault).toLowerCase(),
                yield: figures.rentalYield,
              })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketScoreCards;
