import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { TimePeriod } from '../Buildings3DLayer';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** The sun's direction, the part of the day and the window tip for the hour. */
export const SunDirectionInfo: React.FC<Props> = ({ state, isNightMode }) => {
  const { t } = useTranslation(['search', 'property']);
  const { hour, sunAzimuth, cardinalDirectionFull, timePeriod } = state;
  // Get time period display name
  const getTimePeriodName = () => {
    const names: Record<TimePeriod, string> = {
      dawn: t('search:map.dawn', 'Dawn'),
      morning: t('search:map.morning', 'Morning'),
      noon: t('search:map.noon', 'Noon'),
      afternoon: t('search:map.afternoon', 'Afternoon'),
      sunset: t('search:map.sunset', 'Sunset'),
      dusk: t('search:map.dusk', 'Dusk'),
      night: t('search:map.night', 'Night'),
    };
    return names[timePeriod];
  };

  return (
    <>
      {/* Sun direction info - compact */}
      <div className={`text-center p-1.5 rounded-lg ${isNightMode ? 'bg-slate-800/50' : 'bg-neutral-100'}`}>
        <p className={`text-[10px] ${isNightMode ? 'text-slate-400' : 'text-neutral-500'}`}>
          {t('search:map.sunDirection', 'Sun Direction')}
        </p>
        <p className={`text-sm font-bold ${isNightMode ? 'text-cyan-400' : 'text-primary'}`}>
          {t(`property:map3d.cardinalDirections.${cardinalDirectionFull}`, cardinalDirectionFull)} ({Math.round(sunAzimuth)}°)
        </p>
        <p className={`text-[10px] ${isNightMode ? 'text-slate-500' : 'text-neutral-400'}`}>
          {getTimePeriodName()}
        </p>
      </div>

      {/* Property orientation tip - compact */}
      <div className={`text-[10px] p-1.5 rounded-lg ${isNightMode ? 'bg-cyan-900/30 border border-cyan-500/20' : 'bg-blue-50 border border-blue-200'}`}>
        <p className={`font-medium ${isNightMode ? 'text-cyan-300' : 'text-blue-700'}`}>
          <SoftIcon name="lightbulb" className="inline-block w-3.5 h-3.5 mr-0.5 align-[-2px]" />{t('search:map.orientationTip', 'Tip')}:
        </p>
        <p className={`leading-tight ${isNightMode ? 'text-cyan-200/80' : 'text-blue-600'}`}>
          {hour >= 6 && hour < 12
            ? t('search:map.eastWindows', 'East-facing windows get morning sun')
            : hour >= 12 && hour < 18
              ? t('search:map.southWindows', 'South-facing windows get the most sunlight')
              : t('search:map.westWindows', 'West-facing windows get afternoon/evening sun')
          }
        </p>
      </div>
    </>
  );
};
