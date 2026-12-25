import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { DesktopSunPanel } from './DesktopSunPanel';
import type { Map3DControlsProps } from './map3DControlsProps';

/** The Sun & Shadows button; on desktop the open panel takes its place. */
export const SunShadowsToggle: React.FC<Pick<Map3DControlsProps, 'showShadows' | 'showTimelapse' | 'showFloorIndicator' | 'setShowTimelapse' | 'setShowFloorIndicator' | 'timelapse' | 'shadowDate' | 'setShadowDate' | 'sunPosition' | 'shadowStatus'>> = ({ showShadows, showTimelapse, showFloorIndicator, setShowTimelapse, setShowFloorIndicator, timelapse, shadowDate, setShadowDate, sunPosition, shadowStatus }) => {
  const { t } = useTranslation(['property']);
  // Phones and tablets: the stacked panel does not fit next to the other
  // controls, so it opens as a bar docked to the bottom of the map instead
  // and tucks the floor panel away to leave the view clear.
  const openSunPanel = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && showFloorIndicator) {
      setShowFloorIndicator(false);
    }
    setShowTimelapse(true);
  };

  return (
    <div className={showTimelapse ? 'w-8 sm:w-auto lg:w-52' : 'w-8 sm:w-auto'}>
      {/* Toggle: always here on phones/tablets (the panel docks at the
          bottom there); replaced by the panel itself on desktop */}
      <button
        onClick={() => (showTimelapse ? setShowTimelapse(false) : openSunPanel())}
        aria-pressed={showTimelapse}
        className={`w-full flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 sm:px-4 py-2 sm:py-3 font-medium rounded-lg shadow-lg transition-all border ${
                  showTimelapse ? 'lg:hidden bg-blue-600 text-white border-blue-500' : 'bg-slate-900/90 text-white hover:bg-slate-800 border-slate-700/50'
                }`}
      >
        <SoftIcon name="sun" className="w-5 h-5 sm:w-6 sm:h-6" />
        <span className="hidden sm:inline text-sm">{t('property:shadowTimelapse.title', 'Sun & Shadows')}</span>
      </button>
      {showTimelapse && <DesktopSunPanel timelapse={timelapse} setShowTimelapse={setShowTimelapse} showShadows={showShadows} shadowStatus={shadowStatus} shadowDate={shadowDate} setShadowDate={setShadowDate} sunPosition={sunPosition} />}
    </div>
  );
};
