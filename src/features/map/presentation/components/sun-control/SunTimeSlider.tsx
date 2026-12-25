import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatDecimalHour } from '../../../domain/sunCompass';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** The hour slider with its scale, and the day's sunrise and sunset. */
export const SunTimeSlider: React.FC<Props> = ({ state, isNightMode }) => {
  const { t } = useTranslation(['search', 'property']);
  const { hour, setHour, setIsPlaying, sunriseSunset } = state;
  return (
    <>
      {/* Time slider */}
      <div className="space-y-1">
        <input
          type="range"
          min="0"
          max="23"
          value={hour}
          onChange={(e) => {
            setIsPlaying(false);
            setHour(parseInt(e.target.value));
          }}
          className={`
                w-full h-1.5 rounded-lg appearance-none cursor-pointer
                ${isNightMode
                  ? 'bg-slate-700 [&::-webkit-slider-thumb]:bg-cyan-400'
                  : 'bg-neutral-200 [&::-webkit-slider-thumb]:bg-primary'
                }
                [&::-webkit-slider-thumb]:appearance-none
                [&::-webkit-slider-thumb]:w-3
                [&::-webkit-slider-thumb]:h-3
                [&::-webkit-slider-thumb]:rounded-full
                [&::-webkit-slider-thumb]:cursor-pointer
                [&::-webkit-slider-thumb]:shadow-md
              `}
        />
        <div className={`flex justify-between text-[9px] ${isNightMode ? 'text-slate-500' : 'text-neutral-400'}`}>
          <span>{t('search:ui.sunPositionControl.n12am', '12AM')}</span>
          <span>{t('search:ui.sunPositionControl.n6am', '6AM')}</span>
          <span>{t('search:ui.sunPositionControl.n12pm', '12PM')}</span>
          <span>{t('search:ui.sunPositionControl.n6pm', '6PM')}</span>
          <span>{t('search:ui.sunPositionControl.n11pm', '11PM')}</span>
        </div>
      </div>

      {/* Sunrise/Sunset times display */}
      <div className={`flex justify-between text-[10px] px-1 ${isNightMode ? 'text-cyan-300' : 'text-primary'}`}>
        <span><SoftIcon name="sunrise" className="inline-block w-3.5 h-3.5 mr-0.5 align-[-2px]" />{formatDecimalHour(sunriseSunset.sunrise)}</span>
        <span><SoftIcon name="sunset" className="inline-block w-3.5 h-3.5 mr-0.5 align-[-2px]" />{formatDecimalHour(sunriseSunset.sunset)}</span>
      </div>
    </>
  );
};
