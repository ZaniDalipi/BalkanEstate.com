import React from 'react';
import { useTranslation } from 'react-i18next';
import { LiquidGlassSwitch } from '@/src/shared/components/ui/LiquidGlassSwitch';
import { MapIcon, Squares2x2Icon } from '@/src/shared/icons';

interface VillaViewToggleProps {
    mobileView: 'list' | 'map';
    setMobileView: (view: 'list' | 'map') => void;
}

/** The floating List / Map switch on phones and tablets. */
const VillaViewToggle: React.FC<VillaViewToggleProps> = ({ mobileView, setMobileView }) => {
    const { t } = useTranslation(['search', 'common']);
    return (
        <>
            {/* Floating List/Map toggle */}
            <div
                className="absolute bottom-24 xs:bottom-28 sm:bottom-24 md:bottom-6 landscape:bottom-14 left-0 right-0 z-[100] p-3 sm:p-4 landscape:p-2 pointer-events-none flex justify-center"
                style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}
            >
                <div className="pointer-events-auto mx-auto w-fit" role="tablist" aria-label={t('common:aria.viewToggle')}>
                    <LiquidGlassSwitch
                        options={[
                            { value: 'list', label: t('search:map.list'), icon: <Squares2x2Icon className="w-full h-full" /> },
                            { value: 'map', label: t('search:map.showMap'), icon: <MapIcon className="w-full h-full" /> },
                        ]}
                        value={mobileView}
                        onChange={(val) => setMobileView(val as 'list' | 'map')}
                        size="md"
                    />
                </div>
            </div>
        </>
    );
};

export default VillaViewToggle;
