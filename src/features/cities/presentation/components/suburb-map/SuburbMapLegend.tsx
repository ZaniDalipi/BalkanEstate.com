import React from 'react';
import { useTranslation } from 'react-i18next';
import { CHORO, PALETTE } from '../../../domain/suburbMapColors';

interface Props {
  official: boolean;
  officialSource: string;
  range: { min: number; max: number };
  real: boolean;
  estimatedEdges: boolean;
}

/** The heat scale with its ends in official mode; the palette otherwise. */
const SuburbMapLegend: React.FC<Props> = ({ official, officialSource, range, real, estimatedEdges }) => {
  const { t } = useTranslation();
  return (
    <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2.5 shadow border border-neutral-200 pointer-events-none">
      {official ? (
        <>
          <div className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5">
            €/m² — {officialSource}
          </div>
          <div
            className="w-32 h-3 rounded-full"
            style={{ background: `linear-gradient(to right, ${CHORO.low}, ${CHORO.mid}, ${CHORO.high})` }}
          />
          <div className="flex justify-between mt-1">
            <span className="text-[9px] text-neutral-500">€{range.min.toLocaleString()}</span>
            <span className="text-[9px] text-neutral-500">€{range.max.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1.5">
            <div className="w-4 h-3 rounded-sm" style={{ background: CHORO.noData }} />
            <span className="text-[9px] text-neutral-400">{t('exploreCities:ui.citySuburbMap.noData', 'No data')}</span>
          </div>
        </>
      ) : (
        <>
          <div className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5">
            {real ? t('exploreCities:ui.citySuburbMap.districts', 'Districts') : t('exploreCities:ui.citySuburbMap.approxDistricts2', 'Approx. districts')}
          </div>
          <div className="flex flex-wrap gap-1" style={{ maxWidth: 120 }}>
            {PALETTE.map((c, i) => (
              <div key={i} className="w-3.5 h-3.5 rounded-sm" style={{ background: c }} />
            ))}
          </div>
          {estimatedEdges && (
            <div className="flex items-center gap-1.5 mt-1.5 max-w-[160px]">
              <div className="w-4 h-3 rounded-sm border border-dashed border-neutral-500 flex-shrink-0" />
              <span className="text-[9px] leading-tight text-neutral-500">
                {t('exploreCities:ui.citySuburbMap.dashedEdgesEstimated', 'Dashed edges are estimated from nearby places')}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SuburbMapLegend;
