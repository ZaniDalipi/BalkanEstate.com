/** Street / satellite switch over the picker's map. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MapLayerKind } from '../../hooks/mapPicker/useMapLayer';

const MapTypeToggle: React.FC<{ value: MapLayerKind; onChange: (kind: MapLayerKind) => void }> = ({ value, onChange }) => {
    const { t } = useTranslation(['search']);
    return (
        <div className="absolute top-3 right-3 z-[999] bg-white rounded-lg shadow-md border border-neutral-200 flex p-1 gap-1">
            {(['street', 'satellite'] as const).map((kind) => (
                <button
                    key={kind}
                    type="button"
                    onClick={() => onChange(kind)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${
                        value === kind
                            ? 'bg-primary text-white shadow'
                            : 'text-neutral-600 hover:bg-neutral-100'
                    }`}
                >
                    {t(`search:map.${kind}`)}
                </button>
            ))}
        </div>
    );
};

export default MapTypeToggle;
