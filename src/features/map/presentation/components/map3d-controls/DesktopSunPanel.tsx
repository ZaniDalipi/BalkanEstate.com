import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { PERIOD_ICONS } from '../Map3DConstants';
import { TIMELAPSE_SPEEDS, speedLabel } from '../../../domain/timelapseSpeed';
import { skyGradient } from './skyGradient';
import { SunScrubber, SunDateControl, ShadowStatusNotice, SunReadout, PlayPauseIcon } from './SunPanelParts';
import type { Map3DControlsProps } from './map3DControlsProps';

/** Sun & Shadows on desktop: time and period, sunrise/play/sunset, the scrubber, date, notices, readout and speeds. */
export const DesktopSunPanel: React.FC<Pick<Map3DControlsProps, 'showShadows' | 'setShowTimelapse' | 'timelapse' | 'shadowDate' | 'setShadowDate' | 'sunPosition' | 'shadowStatus'>> = ({ showShadows, setShowTimelapse, timelapse, shadowDate, setShadowDate, sunPosition, shadowStatus }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="hidden lg:block w-52 bg-slate-900/95 backdrop-blur-sm rounded-xl shadow-md overflow-hidden border border-slate-700/50">
      {/* Header with time */}
      <div
        className="p-2 sm:p-3 transition-all duration-500"
        style={{
          background: skyGradient(timelapse.timePeriod)
        }}
      >
        <div className="flex items-center justify-between text-white">
          <div>
            <div className="text-lg sm:text-2xl font-bold">{timelapse.formattedTime}</div>
            <div className="text-[10px] sm:text-sm opacity-90">
              <SoftIcon name={PERIOD_ICONS[timelapse.timePeriod]} className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t(`property:shadowTimelapse.periods.${timelapse.timePeriod}`, timelapse.timePeriod)}
            </div>
          </div>
          <button
            onClick={() => setShowTimelapse(false)}
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center bg-black/20 hover:bg-black/40 transition-all"
          >
            <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="p-2 sm:p-3 space-y-2 sm:space-y-3">
        {/* Play/Pause and quick jumps */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
          <button
            onClick={timelapse.goToSunrise}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm sm:text-lg transition-all"
            title={t('property:map3d.sunrise', 'Sunrise')}
            aria-label={t('property:map3d.sunrise', 'Sunrise')}
          >
            <SoftIcon name="sunrise" className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <button
            onClick={timelapse.toggle}
            className="w-10 h-10 sm:w-14 sm:h-14 rounded-full flex items-center justify-center bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-all"
          >
            <PlayPauseIcon isPlaying={timelapse.isPlaying} className="w-4 h-4 sm:w-6 sm:h-6" />
          </button>
          <button
            onClick={timelapse.goToSunset}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm sm:text-lg transition-all"
            title={t('property:map3d.sunset', 'Sunset')}
            aria-label={t('property:map3d.sunset', 'Sunset')}
          >
            <SoftIcon name="sunset" className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        <SunScrubber timelapse={timelapse} />
        <SunDateControl shadowDate={shadowDate} setShadowDate={setShadowDate} />
        <ShadowStatusNotice showShadows={showShadows} shadowStatus={shadowStatus} />
        <SunReadout sunPosition={sunPosition} />

        {/* Speed controls */}
        <div className="flex items-center justify-center gap-0.5 sm:gap-1">
          {TIMELAPSE_SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => timelapse.setSpeed(s)}
              className={`px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium rounded transition-all ${
                            timelapse.speed === s
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
            >
              {speedLabel(s)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
