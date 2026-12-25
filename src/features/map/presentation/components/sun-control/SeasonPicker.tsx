import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { SEASONS } from './seasons';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** The four seasons (the current date when none is picked). */
export const SeasonPicker: React.FC<Props> = ({ state, isNightMode }) => {
  const { t } = useTranslation(['search', 'property']);
  const { selectedSeason, setSelectedSeason } = state;
  return (
    <div className="space-y-1">
      <p className={`text-[10px] ${isNightMode ? 'text-slate-400' : 'text-neutral-500'}`}>
        {t('search:map.season', 'Season')}
      </p>
      <div className="flex items-center gap-1">
        {SEASONS.map((season) => (
          <button
            key={season.id}
            onClick={() => setSelectedSeason(season.id)}
            className={`
                    flex-1 flex items-center justify-center p-1.5 rounded-md text-xs
                    transition-all
                    ${selectedSeason === season.id
                      ? isNightMode
                        ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/50'
                        : 'bg-primary/20 text-primary border border-primary/50'
                      : isNightMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                    }
                  `}
            title={t(`search:map.seasons.${season.id}`, season.label)}
          >
            <SoftIcon name={season.icon} className="w-5 h-5 mx-auto" />
          </button>
        ))}
      </div>
    </div>
  );
};
