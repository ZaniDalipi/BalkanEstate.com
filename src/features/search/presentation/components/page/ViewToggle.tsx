import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapIcon, Squares2x2Icon } from '@/src/shared/icons';
import { LiquidGlassSwitch } from '@/src/shared/components/ui/LiquidGlassSwitch';

/** The floating List / Map switch on phones and tablets, with the "Tap Map" hint above it. */
const ViewToggle: React.FC<{ view: 'list' | 'map'; showMapHint: boolean; onChange: (view: 'list' | 'map') => void }> = ({ view, showMapHint, onChange }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="absolute bottom-28 xs:bottom-32 sm:bottom-28 md:bottom-6 landscape:bottom-16 left-0 right-0 z-[100] p-3 sm:p-4 landscape:p-2 pointer-events-none flex justify-center" style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}>
      {showMapHint && (
          <div className="absolute bottom-full right-1/2 translate-x-[70%] mb-2 pointer-events-auto ">
              <div className="relative bg-primary text-white px-3 py-1.5 rounded-lg shadow-lg text-xs font-medium whitespace-nowrap">
            <span>{t('search:ui.searchPage.tapMap', 'Tap "Map"')}</span>
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-6 border-transparent border-t-primary"></div>
          </div>
        </div>
      )}
      <div className="pointer-events-auto mx-auto w-fit" role="tablist" aria-label={t('search:ui.searchPage.viewToggle', 'View toggle')}>
        <LiquidGlassSwitch
          options={[
            { value: 'list', label: 'List', icon: <Squares2x2Icon className="w-full h-full" /> },
            { value: 'map', label: 'Map', icon: <MapIcon className="w-full h-full" /> },
          ]}
          value={view}
          onChange={(val) => onChange(val as 'list' | 'map')}
          size="md"
        />
      </div>
    </div>
  );
};

export default ViewToggle;
