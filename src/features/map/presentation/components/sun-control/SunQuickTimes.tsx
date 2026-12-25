import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatDecimalHour } from '../../../domain/sunCompass';
import { SunriseIcon, NoonIcon, SunsetIcon, PlayIcon, PauseIcon } from './sunIcons';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** Jump to sunrise, noon or sunset, or play the day. */
export const SunQuickTimes: React.FC<Props> = ({ state, isNightMode }) => {
  const { t } = useTranslation(['search', 'property']);
  const { isPlaying, setIsPlaying, timePeriod, sunriseSunset, setTime } = state;
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => setTime(Math.round(sunriseSunset.sunrise))}
        className={`
                flex-1 flex items-center justify-center p-1.5 rounded-md text-[10px] font-medium
                transition-all
                ${timePeriod === 'dawn'
                  ? 'bg-gradient-to-r from-orange-400 to-pink-400 text-white shadow-sm'
                  : isNightMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }
              `}
        title={`${t('search:map.sunrise', 'Sunrise')} - ${formatDecimalHour(sunriseSunset.sunrise)}`}
      >
        <SunriseIcon className="w-3 h-3" />
      </button>

      <button
        onClick={() => setTime(12)}
        className={`
                flex-1 flex items-center justify-center p-1.5 rounded-md text-[10px] font-medium
                transition-all
                ${timePeriod === 'noon'
                  ? 'bg-gradient-to-r from-yellow-300 to-sky-400 text-slate-800 shadow-sm'
                  : isNightMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }
              `}
        title={t('search:map.noon', 'Noon')}
      >
        <NoonIcon className="w-3 h-3" />
      </button>

      <button
        onClick={() => setTime(Math.round(sunriseSunset.sunset))}
        className={`
                flex-1 flex items-center justify-center p-1.5 rounded-md text-[10px] font-medium
                transition-all
                ${timePeriod === 'sunset'
                  ? 'bg-gradient-to-r from-orange-500 to-purple-500 text-white shadow-sm'
                  : isNightMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }
              `}
        title={`${t('search:map.sunset', 'Sunset')} - ${formatDecimalHour(sunriseSunset.sunset)}`}
      >
        <SunsetIcon className="w-3 h-3" />
      </button>

      {/* Play/Pause - compact */}
      <button
        onClick={() => setIsPlaying(!isPlaying)}
        className={`
                flex-1 flex items-center justify-center p-1.5 rounded-md
                transition-all
                ${isPlaying
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-sm'
                  : isNightMode
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }
              `}
        title={isPlaying ? t('search:map.pauseAnimation', 'Pause') : t('search:map.playAnimation', 'Play')}
      >
        {isPlaying ? <PauseIcon className="w-3 h-3" /> : <PlayIcon className="w-3 h-3" />}
      </button>
    </div>
  );
};
