import React, { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import type { DestinationDraft } from '../../../domain/villaDestinationDraft';
import { fieldClass, labelClass } from './destinationFieldStyles';

// Leaflet and its tile layers are a heavy import, and an admin who only
// renames a destination or swaps its photo never needs them, so the picker is
// fetched the first time the map is actually revealed.
const MapLocationPicker = lazy(() => import('@/src/features/seller/MapLocationPicker.lazy'));

/** Where the villas map flies: set on the map, or typed when the exact pair is known. */
const DestinationPositionSection: React.FC<{
    draft: DestinationDraft;
    set: (patch: Partial<DestinationDraft>) => void;
    isPinned: boolean;
    mapSession: { zoom: number } | null;
    toggleMap: () => void;
    mapCentre: { lat: number; lng: number };
}> = ({ draft, set, isPinned, mapSession, toggleMap, mapCentre }) => {
    const { t } = useTranslation(['admin']);
    return (
        <div className="rounded-xl border border-gray-200 p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {t('admin:villaDestinations.position', 'Map position')}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                        {isPinned
                            ? t('admin:villaDestinations.positionPinned', 'Where the villas map flies when a visitor opens this card.')
                            : t('admin:villaDestinations.positionMissing', 'No position yet — search for the place on the map, or tap it, to set one.')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={toggleMap}
                    className="whitespace-nowrap rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-neutral-200"
                >
                    {mapSession
                        ? t('admin:villaDestinations.hideMap', 'Hide map')
                        : t('admin:villaDestinations.pickOnMap', 'Set on map')}
                </button>
            </div>

            {mapSession && (
                <Suspense
                    fallback={
                        <div className="flex h-96 items-center justify-center rounded-lg border-2 border-dashed border-gray-200">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        </div>
                    }
                >
                    <MapLocationPicker
                        lat={mapCentre.lat}
                        lng={mapCentre.lng}
                        zoom={mapSession.zoom}
                        address={[draft.name, draft.country].filter(Boolean).join(', ')}
                        country={draft.country}
                        title={t('admin:villaDestinations.position', 'Map position')}
                        onLocationChange={(lat, lng) =>
                            // Six decimals is ~11cm — past the point
                            // where more digits mean anything for a
                            // card that frames a whole town.
                            set({ lat: lat.toFixed(6), lng: lng.toFixed(6) })
                        }
                        onZoomChange={zoom => set({ zoom: String(zoom) })}
                    />
                </Suspense>
            )}

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                    <label className={labelClass} htmlFor="vd-lat">{t('admin:villaDestinations.lat', 'Latitude')}</label>
                    <input id="vd-lat" className={fieldClass} value={draft.lat} onChange={e => set({ lat: e.target.value })} inputMode="decimal" />
                </div>
                <div>
                    <label className={labelClass} htmlFor="vd-lng">{t('admin:villaDestinations.lng', 'Longitude')}</label>
                    <input id="vd-lng" className={fieldClass} value={draft.lng} onChange={e => set({ lng: e.target.value })} inputMode="decimal" />
                </div>
                <div>
                    <label className={labelClass} htmlFor="vd-zoom">{t('admin:villaDestinations.zoom', 'Zoom')}</label>
                    <input id="vd-zoom" className={fieldClass} value={draft.zoom} onChange={e => set({ zoom: e.target.value })} inputMode="numeric" />
                </div>
            </div>
            <p className="mt-1 text-[11px] text-gray-400">
                {t('admin:villaDestinations.positionHint', 'Filled in by the map. Type here only when you already have the exact pair.')}
            </p>
        </div>
    );
};

export default DestinationPositionSection;
