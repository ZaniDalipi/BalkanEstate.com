import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbStats } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { clamp } from '../../../domain/cityMetrics';
import { demandLevel, type InvestmentGrade } from '../../../domain/suburbProfile';

/** The investment grade spelled out, buyer demand, the property mix and the highlights. */
const SuburbProfileDetails: React.FC<{ stats: SuburbStats; grade: InvestmentGrade }> = ({ stats, grade }) => {
  const { t } = useTranslation();
  const demand = demandLevel(stats.demandScore);
  const mix = [
    { label: 'Apartments', value: stats.propertyMix.apartments, color: 'bg-primary' },
    { label: 'Houses', value: stats.propertyMix.houses, color: 'bg-emerald-500' },
    { label: 'Commercial', value: stats.propertyMix.commercial, color: 'bg-primary' },
  ];

  return (
    <>
      <div className={`flex items-center gap-3 p-3 rounded-lg border ${grade.bg} ${grade.border}`}>
        <SoftIcon name="shield" className="w-6 h-6 flex-shrink-0" />
        <div>
          <div className={`text-xs font-bold ${grade.text}`}>{t('exploreCities:ui.suburbDetailPanel.grade', 'Grade')} {grade.grade} — {grade.label}</div>
          <div className={`text-[10px] ${grade.text} opacity-75`}>{t(grade.descKey, grade.descDefault)}</div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-neutral-700 flex items-center gap-1.5">
            <SoftIcon name="flame" className="w-5 h-5 flex-shrink-0" />
            {t('exploreCities:ui.suburbDetailPanel.buyerDemand', 'Buyer Demand')}
          </span>
          <span className="text-xs font-bold text-neutral-700 inline-flex items-center gap-1">
            <SoftIcon name={demand.icon} className="w-4 h-4" />
            {t(demand.key, demand.fallback)}
            <span className="text-neutral-400 font-normal ml-1">({stats.demandScore}/100)</span>
          </span>
        </div>
        <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-amber-500 transition-all duration-700" style={{ width: `${clamp(stats.demandScore, 0, 100)}%` }} />
        </div>
        <div className="flex justify-between mt-1 text-[9px] text-neutral-400">
          <span>0</span><span>50</span><span>100</span>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-neutral-700 mb-2.5 flex items-center gap-1.5">
          <SoftIcon name="chart" className="w-5 h-5 flex-shrink-0" />
          {t('exploreCities:ui.suburbDetailPanel.propertyMix', 'Property Mix')}
        </p>
        <div className="space-y-2">
          {mix.map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-2">
              <span className="text-[10px] text-neutral-500 w-20 flex-shrink-0">{label}</span>
              <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${clamp(value, 0, 100)}%` }} />
              </div>
              <span className="text-[10px] font-semibold text-neutral-600 w-8 text-right">{value}%</span>
            </div>
          ))}
        </div>
      </div>

      {stats.highlights.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">{t('exploreCities:ui.suburbDetailPanel.highlights', 'Highlights')}</p>
          {stats.highlights.map((h, i) => (
            <div key={i} className="flex items-start gap-2 p-2.5 bg-neutral-50 rounded-lg">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
              <p className="text-xs text-neutral-700 leading-relaxed">{h}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default SuburbProfileDetails;
