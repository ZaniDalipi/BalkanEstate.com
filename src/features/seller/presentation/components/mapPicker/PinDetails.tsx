/** Under the picker's map: how to use it, and the pin's coordinates. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

const PinDetails: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
    const { t } = useTranslation(['search']);
    return (
        <>
            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-800">
                    <SoftIcon name="lightbulb" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('search:map.tips')}
                </p>
            </div>

            {/* Coordinates */}
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-neutral-50 p-2 rounded border border-neutral-200">
                    <span className="text-neutral-500">{t('search:map.latitude')}</span> <span className="font-mono font-semibold text-neutral-800">{lat.toFixed(6)}</span>
                </div>
                <div className="bg-neutral-50 p-2 rounded border border-neutral-200">
                    <span className="text-neutral-500">{t('search:map.longitude')}</span> <span className="font-mono font-semibold text-neutral-800">{lng.toFixed(6)}</span>
                </div>
            </div>
        </>
    );
};

export default PinDetails;
