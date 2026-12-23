import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { clamp, healthBand, type CityFigures } from '../../../domain/cityMetrics';

/** The composite health score as a ring, with the four figures behind it. */
const MarketHealthCard: React.FC<{ figures: CityFigures }> = ({ figures }) => {
  const { t } = useTranslation(['exploreCities']);
  const score = figures.healthScore;
  const band = healthBand(score);
  const parts = [
    { label: t('cityCard.demand'), val: figures.demandScore, max: 100 },
    { label: t('cityCard.investment'), val: figures.investmentScore, max: 100 },
    { label: t('cityCard.rentalYield'), val: figures.rentalYield, max: 10, suffix: '%' },
    { label: t('cityCard.yoyGrowth'), val: figures.yoyGrowth, max: 20, suffix: '%', signed: true },
  ];

  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6 mb-8">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-32 h-32 flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="8" />
            <circle
              cx="50" cy="50" r="42" fill="none"
              className={band.ring}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(score / 100) * 264} 264`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-neutral-900">{score}</span>
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">/100</span>
          </div>
        </div>
        <div className="flex-1 w-full">
          <h3 className="text-lg font-bold text-neutral-900 mb-1 flex items-center gap-2">
            <SoftIcon name="shield" className="w-6 h-6 flex-shrink-0" />
            {t('dashboard.marketHealth', 'Market Health Score')}
          </h3>
          <p className={`text-sm font-bold mb-4 ${band.color}`}>{t(band.labelKey, band.labelDefault)}</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {parts.map(({ label, val, max, suffix, signed }) => (
              <div key={label} className="flex items-center gap-2">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs text-neutral-500 truncate">{label}</span>
                    <span className="text-xs font-bold text-neutral-700">
                      {signed && val > 0 ? '+' : ''}{val}{suffix}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${clamp((Math.abs(val) / max) * 100, 0, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketHealthCard;
