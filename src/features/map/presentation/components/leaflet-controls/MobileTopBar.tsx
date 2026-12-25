import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon, XCircleIcon, CrosshairsIcon } from '@/src/shared/icons';
import SunPositionControl from '../SunPositionControl';
import { MobileMapOptionsButton } from './MobileMapOptionsButton';
import { MobileDrawnAreaActions } from './MobileDrawnAreaActions';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'show3DBuildings'
  | 'isMapOptionsOpen'
  | 'setIsMapOptionsOpen'
  | 'selectedMapOption'
  | 'selectedClimateRisk'
  | 'handleMapOptionChange'
  | 'handleClimateRiskChange'
  | 'isDrawing'
  | 'onDrawStart'
  | 'drawnBounds'
  | 'onDrawComplete'
  | 'isAuthenticated'
  | 'onSaveSearch'
  | 'isSaving'
  | 'onRecenter'
  | 'onResetView'
  | 'handleShadowTimeChange'
  | 'handleSeasonChange'
>;

/** The phone top-right bar: map options, reset, recenter, draw; the sun control and area actions below. */
export const MobileTopBar: React.FC<Props> = (props) => {
  const { show3DBuildings, isDrawing, onDrawStart, drawnBounds, onRecenter, onResetView, handleShadowTimeChange, handleSeasonChange } = props;
  const { t } = useTranslation(['search']);
  return (
    <div className="absolute top-16 right-2 z-[999] md:hidden">
      <div className="flex flex-col gap-1.5 items-end">
        {/* Main control bar - liquid glass effect */}
        <div
          className="flex items-center gap-1 p-1.5 rounded-2xl shadow-md border border-white/30"
          style={{
            background: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          }}
        >
          {/* Map Options Button */}
          <MobileMapOptionsButton {...props} />

          {/* Reset View - zoom out to see all Balkans */}
          {onResetView && (
            <button
              onClick={onResetView}
              className="p-2 rounded-xl hover:bg-white/50 text-neutral-600 active:scale-95"
              title={t('search:map.resetView', 'Reset view')}
              aria-label={t('search:map.resetView', 'Reset view')}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
              </svg>
            </button>
          )}

          {/* Recenter */}
          <button
            onClick={onRecenter}
            className="p-2 rounded-xl hover:bg-white/50 text-neutral-600 active:scale-95"
            title={t('search:map.centerOnLocation')}
          >
            <CrosshairsIcon className="w-5 h-5" />
          </button>

          {/* Draw */}
          <button
            onClick={onDrawStart}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all active:scale-95 ${
              isDrawing ? 'bg-red-500 text-white' : 'bg-neutral-800 text-white'
            }`}
            title={isDrawing ? t('search:map.cancel') : t('search:map.drawArea')}
          >
            {isDrawing ? <XCircleIcon className="w-4 h-4" /> : <PencilIcon className="w-4 h-4" />}
            <span className="text-xs font-semibold">{isDrawing ? t('search:map.cancel') : t('search:map.draw', 'Draw')}</span>
          </button>
        </div>

        {/* Sun Position Control - compact version for mobile */}
        {show3DBuildings && (
          <SunPositionControl
            onDateTimeChange={handleShadowTimeChange}
            onSeasonChange={handleSeasonChange}
            isNightMode={false}
            enabled={show3DBuildings}
            compact={true}
          />
        )}

        {/* Drawn bounds actions - glass pill style */}
        {drawnBounds && !isDrawing && (
          <MobileDrawnAreaActions {...props} />
        )}
      </div>
    </div>
  );
};
