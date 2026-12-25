import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { getCardinalDirection } from '../../../domain/sunCompass';
import { SunTimeScrubber, SunDateStepper } from '../SunTimeScrubber';
import type { Map3DControlsProps } from './map3DControlsProps';

// Pieces shared by the desktop panel and the docked tablet/phone bar

/** The time-of-day slider; dragging pauses the time-lapse. */
export const SunScrubber: React.FC<Pick<Map3DControlsProps, 'timelapse'>> = ({ timelapse }) => {
  const { t } = useTranslation(['property']);
  return (
    <SunTimeScrubber
      progress={timelapse.progress}
      onScrubStart={timelapse.pause}
      onScrub={timelapse.seekToProgress}
      label={t('property:shadowTimelapse.timeOfDay', 'Time of day')}
      valueText={timelapse.formattedTime}
    />
  );
};

/** Date the sun is simulated for — shadows are far longer in winter. */
export const SunDateControl: React.FC<Pick<Map3DControlsProps, 'shadowDate' | 'setShadowDate'>> = ({ shadowDate, setShadowDate }) => {
  const { t, i18n } = useTranslation(['property']);
  if (!shadowDate || !setShadowDate) return null;
  return (
    <SunDateStepper
      date={shadowDate}
      onChange={setShadowDate}
      locale={i18n.language}
      labels={{
        prevMonth: t('property:shadowTimelapse.prevMonth', 'Previous month'),
        prevDay: t('property:shadowTimelapse.prevDay', 'Previous day'),
        nextDay: t('property:shadowTimelapse.nextDay', 'Next day'),
        nextMonth: t('property:shadowTimelapse.nextMonth', 'Next month'),
        today: t('property:shadowTimelapse.today', 'Today'),
      }}
    />
  );
};

/** Say so when shadows can't be shown, instead of silently showing none. */
export const ShadowStatusNotice: React.FC<Pick<Map3DControlsProps, 'showShadows' | 'shadowStatus'>> = ({ showShadows, shadowStatus }) => {
  const { t } = useTranslation(['property']);
  return showShadows && shadowStatus?.state === 'failed' ? (
    <p className="text-[10px] sm:text-xs text-amber-300 leading-snug" title={shadowStatus.reason}>
      <SoftIcon name="warning" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('property:shadowTimelapse.unavailable', 'Shadows are not supported in this browser')}
    </p>
  ) : showShadows && shadowStatus?.state === 'ready' && shadowStatus.buildings === 0 ? (
    <p className="text-[10px] sm:text-xs text-slate-400 leading-snug">
      {t('property:shadowTimelapse.noBuildings', 'No 3D building data around here yet')}
    </p>
  ) : null;
};

/** Where the sun is: its compass direction and bearing, and its elevation. */
export const SunReadout: React.FC<Pick<Map3DControlsProps, 'sunPosition'>> = ({ sunPosition }) => {
  const { t } = useTranslation(['property']);
  if (!sunPosition) return null;
  const cardinal = getCardinalDirection(sunPosition.azimuth);
  return (
    <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs text-slate-300 whitespace-nowrap">
      <span title={t('property:shadowTimelapse.sunDirection', 'Sun direction')}>
        <SoftIcon name="target" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t(`property:map3d.cardinalDirections.${cardinal}`, cardinal)} {Math.round(sunPosition.azimuth)}°
      </span>
      <span title={t('property:shadowTimelapse.sunElevation', 'Sun elevation')}>
        <SoftIcon name={sunPosition.altitude > 0 ? 'sun' : 'moon'} className="inline-block w-4 h-4 mr-1 align-[-3px]" />
        {sunPosition.altitude > 0
          ? `${Math.round(sunPosition.altitude)}°`
          : t('property:shadowTimelapse.belowHorizon', 'Below horizon')}
      </span>
    </div>
  );
};

/** Pause bars while playing, else the play triangle (nudged right). */
export const PlayPauseIcon: React.FC<{ isPlaying: boolean; className: string }> = ({ isPlaying, className }) => isPlaying ? (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
) : (
  <svg className={`${className} ml-0.5`} fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
);
