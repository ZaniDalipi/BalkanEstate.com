import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbData } from '@/src/shared/types/suburb.types';
import DataFreshness from '../DataFreshness';

interface Props {
  suburbData: SuburbData;
  /** When the outlines were fetched from OpenStreetMap, if they were. */
  geoFetchedAt?: string;
}

const SOURCE_CHIP: Record<SuburbData['dataSource'], string> = {
  research: 'bg-blue-50 text-blue-600 border border-blue-200',
  gemini: 'bg-violet-50 text-violet-600 border border-violet-200',
  fallback: 'bg-amber-50 text-amber-600 border border-amber-200',
};

/** Where the neighbourhood figures come from, and how old they are. */
const NeighbourhoodSourceBadges: React.FC<Props> = ({ suburbData, geoFetchedAt }) => {
  const { t } = useTranslation();
  const k = 'exploreCities:ui.cityDashboard';
  const label = suburbData.dataSource === 'research'
    ? t(`${k}.marketResearchData`, '◈ Market Research Data')
    : suburbData.dataSource === 'gemini'
      ? t(`${k}.balkanestateAiAnalysis2`, '✦ BalkanEstate AI Analysis')
      : t(`${k}.estimatedDataUpdating`, 'Estimated data · updating…');

  return (
    <div className="flex flex-col gap-1 items-start">
      <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full w-fit ${SOURCE_CHIP[suburbData.dataSource]}`}>
        {label}
      </span>
      {suburbData.officialSourceName && suburbData.officialSourceUrl && (
        <a
          href={suburbData.officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] text-blue-500 hover:text-blue-700 hover:underline transition-colors"
          title={t(`${k}.viewOfficialDataSource`, 'View official data source')}
        >
          {t(`${k}.dataAnchoredTo`, 'Data anchored to')} {suburbData.officialSourceName} ↗
        </a>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <DataFreshness fetchedAt={suburbData.lastUpdated} />
        {geoFetchedAt && <DataFreshness fetchedAt={geoFetchedAt} sourceLabel="OpenStreetMap" />}
      </div>
    </div>
  );
};

export default NeighbourhoodSourceBadges;
