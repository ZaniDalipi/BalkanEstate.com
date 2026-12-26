import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HEATMAP_RANGES, useHeatmap, type HeatmapRange } from '../hooks/useHeatmap';
import HeatmapCards from './heatmap/HeatmapCards';

const RANGE_NAMES: Record<HeatmapRange, string> = { today: 'Today', week: 'Week', month: 'Month' };

const Placeholders: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" aria-label={label} className="space-y-4 sm:space-y-6">
    <div className="h-64 animate-shimmer rounded-xl bg-gray-200" />
    <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
      {[0, 1, 2, 3].map((card) => <div key={card} className="h-56 animate-shimmer rounded-xl bg-gray-200" />)}
    </div>
  </div>
);

/** What visitors look at and use, and how far they come towards a plan. */
const InteractionHeatmap: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [range, setRange] = useState<HeatmapRange>('week');
  const { data, isError, refetch } = useHeatmap(range);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">{t('admin:analytics.interactionHeatmap', 'Interaction Heatmap')}</h2>
          <p className="mt-1 max-w-2xl text-sm text-gray-600">
            {t('admin:heatmap.whoIsCounted', 'Counts visitors who accepted analytics cookies. Visits from before counting began are not shown.')}
          </p>
        </div>
        <div className="flex flex-shrink-0 gap-2">
          {HEATMAP_RANGES.map((name) => (
            <button
              key={name} type="button" aria-pressed={range === name} onClick={() => setRange(name)}
              className={`min-h-[44px] flex-1 rounded-lg px-4 font-medium transition-colors ${range === name ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
            >
              {t(`admin:heatmap.ranges.${name}`, RANGE_NAMES[name])}
            </button>
          ))}
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          <p>{t('admin:errors.failedToLoadAnalytics', 'Failed to load analytics data')}</p>
          <button type="button" onClick={() => void refetch()} className="min-h-[44px] rounded-lg bg-red-600 px-4 font-semibold text-white hover:bg-red-700">
            {t('common:tryAgain', 'Try Again')}
          </button>
        </div>
      )}
      {data ? <HeatmapCards data={data} /> : !isError && <Placeholders label={t('admin:loading.loadingHeatmap', 'Loading heatmap…')} />}
    </div>
  );
};

export default InteractionHeatmap;
