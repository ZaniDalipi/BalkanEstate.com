import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';

/** The top neighbourhoods and the market insights, each shown when there are any. */
const CityHighlights: React.FC<{ city: CityMarketData }> = ({ city }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {city.topNeighborhoods && city.topNeighborhoods.length > 0 && (
        <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6">
          <h3 className="text-lg font-bold text-neutral-900 mb-4 flex items-center gap-2">
            <SoftIcon name="building" className="w-6 h-6 flex-shrink-0" />
            {t('sections.topNeighborhoods')}
          </h3>
          <div className="space-y-3">
            {city.topNeighborhoods.map((neighborhood, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg hover:bg-primary/5 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                  {idx + 1}
                </div>
                <span className="text-sm font-medium text-neutral-800">{neighborhood}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {city.highlights && city.highlights.length > 0 && (
        <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6">
          <h3 className="text-lg font-bold text-neutral-900 mb-4 flex items-center gap-2">
            <SoftIcon name="chart" className="w-6 h-6 flex-shrink-0" />
            {t('sections.marketInsights')}
          </h3>
          <div className="space-y-3">
            {city.highlights.map((highlight, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 bg-neutral-50 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                <p className="text-sm text-neutral-700 leading-relaxed">{highlight}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CityHighlights;
