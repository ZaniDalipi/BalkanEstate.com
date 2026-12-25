import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { PERIOD_ICONS } from '../Map3DConstants';
import { speedLabel, nextSpeed } from '../../../domain/timelapseSpeed';
import { skyGradient } from './skyGradient';
import { SunScrubber, SunDateControl, ShadowStatusNotice, SunReadout, PlayPauseIcon } from './SunPanelParts';
import type { Map3DControlsProps } from './map3DControlsProps';

/** Phones & tablets: Sun & Shadows docked along the bottom of the map. */
export const DockedSunBar: React.FC<Pick<Map3DControlsProps, 'showShadows' | 'setShowTimelapse' | 'timelapse' | 'shadowDate' | 'setShadowDate' | 'sunPosition' | 'shadowStatus'>> = ({ showShadows, setShowTimelapse, timelapse, shadowDate, setShadowDate, sunPosition, shadowStatus }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="lg:hidden absolute inset-x-2 bottom-2 z-30 bg-slate-900/95 backdrop-blur-sm rounded-xl shadow-md border border-slate-700/50 p-2 sm:p-3 space-y-1.5 sm:space-y-2">
      <div className="flex items-center gap-2">
        <div
          className="min-w-0 rounded-lg px-2 py-1 text-white"
          style={{ background: skyGradient(timelapse.timePeriod) }}
        >
          <div className="text-sm sm:text-lg font-bold leading-tight whitespace-nowrap">{timelapse.formattedTime}</div>
          <div className="text-[10px] sm:text-xs opacity-90 leading-tight truncate">
            <SoftIcon name={PERIOD_ICONS[timelapse.timePeriod]} className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t(`property:shadowTimelapse.periods.${timelapse.timePeriod}`, timelapse.timePeriod)}
          </div>
        </div>
        <button onClick={timelapse.goToSunrise} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm" title={t('property:map3d.sunrise', 'Sunrise')} aria-label={t('property:map3d.sunrise', 'Sunrise')}><SoftIcon name="sunrise" className="w-5 h-5" /></button>
        <button
          onClick={timelapse.toggle}
          aria-label={timelapse.isPlaying ? t('search:map.pauseAnimation', 'Pause') : t('search:map.playAnimation', 'Play')}
          className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0 rounded-full flex items-center justify-center bg-blue-600 hover:bg-blue-500 text-white shadow"
        >
          <PlayPauseIcon isPlaying={timelapse.isPlaying} className="w-4 h-4" />
        </button>
        <button onClick={timelapse.goToSunset} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm" title={t('property:map3d.sunset', 'Sunset')} aria-label={t('property:map3d.sunset', 'Sunset')}><SoftIcon name="sunset" className="w-5 h-5" /></button>
        <button
          onClick={() => timelapse.setSpeed(nextSpeed(timelapse.speed))}
          title={t('property:shadowTimelapse.speed', 'Speed')}
          className="ml-auto px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] sm:text-xs font-semibold tabular-nums"
        >
          {speedLabel(timelapse.speed)}
        </button>
        <button
          onClick={() => setShowTimelapse(false)}
          aria-label={t('common:close', 'Close')}
          className="w-7 h-7 flex-shrink-0 rounded-full flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-200"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <SunScrubber timelapse={timelapse} />
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0"><SunDateControl shadowDate={shadowDate} setShadowDate={setShadowDate} /></div>
        <div className="flex-shrink-0"><SunReadout sunPosition={sunPosition} /></div>
      </div>
      <ShadowStatusNotice showShadows={showShadows} shadowStatus={shadowStatus} />
    </div>
  );
};
