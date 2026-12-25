import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatWholeHour, timePeriodGradient } from '../../../domain/sunCompass';
import { SunriseIcon, NoonIcon, SunsetIcon, MoonPhaseIcon } from './sunIcons';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** The desktop card's header: the hour, the sun's direction and bearing; tap to open. */
export const SunControlSummary: React.FC<Props> = ({ state, isNightMode }) => {
  const { t } = useTranslation(['search', 'property']);
  const { hour, isExpanded, setIsExpanded, sunAzimuth, cardinalDirection, timePeriod } = state;
  // Get sun icon based on time
  const getSunIcon = () => {
    if (hour >= 5 && hour < 8) return <SunriseIcon className="w-4 h-4" />;
    if (hour >= 8 && hour < 17) return <NoonIcon className="w-4 h-4" />;
    if (hour >= 17 && hour < 20) return <SunsetIcon className="w-4 h-4" />;
    return <MoonPhaseIcon className="w-4 h-4" />;
  };

  return (
    <button
      onClick={() => setIsExpanded(!isExpanded)}
      className={`
          flex items-center gap-2 w-full
          ${isNightMode ? 'text-white' : 'text-neutral-800'}
        `}
    >
      <div className={`
          p-1 rounded-md bg-gradient-to-br ${timePeriodGradient(timePeriod)} flex-shrink-0
        `}>
        {getSunIcon()}
      </div>
      <div className="flex flex-col items-start min-w-0 flex-1">
        <span className="text-xs font-semibold truncate">
          {formatWholeHour(hour)}
        </span>
        <span className={`text-[10px] truncate ${isNightMode ? 'text-cyan-400' : 'text-primary'}`}>
          <SoftIcon name="sun" className="inline-block w-3.5 h-3.5 mr-0.5 align-[-2px]" />{t(`property:map3d.cardinalDirections.${cardinalDirection}`, cardinalDirection)} ({Math.round(sunAzimuth)}°)
        </span>
      </div>
      <svg
        className={`w-3 h-3 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
};
