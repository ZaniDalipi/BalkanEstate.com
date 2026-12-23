import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbData } from '@/src/shared/types/suburb.types';
import DataFreshness from '../DataFreshness';

const BADGE: Record<SuburbData['dataSource'], string> = {
  research: 'bg-blue-50 text-blue-600 border border-blue-200',
  gemini: 'bg-violet-50 text-violet-600 border border-violet-200',
  fallback: 'bg-amber-50 text-amber-600 border border-amber-200',
};

/** Where the neighbourhood figures came from, their official anchor, and how fresh they are. */
const SuburbSourceInfo: React.FC<{ data: SuburbData; shapesFetchedAt?: string | null }> = ({ data, shapesFetchedAt }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="flex flex-col gap-1 items-start">
      <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full w-fit ${BADGE[data.dataSource] ?? BADGE.fallback}`}>
        {data.dataSource === 'research'
          ? t('exploreCities:ui.cityDashboard.marketResearchData', '◈ Market Research Data')
          : data.dataSource === 'gemini'
            ? t('exploreCities:ui.cityDashboard.balkanestateAiAnalysis2', '✦ BalkanEstate AI Analysis')
            : t('exploreCities:ui.cityDashboard.estimatedDataUpdating', 'Estimated data · updating…')}
      </span>
      {data.officialSourceName && data.officialSourceUrl && (
        <a
          href={data.officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] text-blue-500 hover:text-blue-700 hover:underline transition-colors"
          title={t('exploreCities:ui.cityDashboard.viewOfficialDataSource', 'View official data source')}
        >
          {t('exploreCities:ui.cityDashboard.dataAnchoredTo', 'Data anchored to')} {data.officialSourceName} ↗
        </a>
      )}
      {/* When these numbers were pulled, so a reader can tell this week's
          market from last quarter's. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <DataFreshness fetchedAt={data.lastUpdated} />
        {shapesFetchedAt && <DataFreshness fetchedAt={shapesFetchedAt} sourceLabel="OpenStreetMap" />}
      </div>
    </div>
  );
};

export default SuburbSourceInfo;
