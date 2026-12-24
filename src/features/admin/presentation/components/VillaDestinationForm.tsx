import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { validateVillaDestination } from '@/src/shared/utils/validation';
import { findCityCentre, findCountryCentre } from '@/shared/geo';
import { FALLBACK_CENTRE, parseCoordinate, parseZoom, DestinationDraft } from '../../domain/villaDestinationDraft';
import { fieldClass, labelClass } from './villa-destination/destinationFieldStyles';
import { useDestinationPhotoUpload } from './villa-destination/useDestinationPhotoUpload';
import DestinationIdentityFields from './villa-destination/DestinationIdentityFields';
import DestinationPositionSection from './villa-destination/DestinationPositionSection';
import DestinationPhotoSection from './villa-destination/DestinationPhotoSection';

interface Props {
    draft: DestinationDraft;
    saving: boolean;
    onChange: (draft: DestinationDraft) => void;
    onCancel: () => void;
    onSave: (draft: DestinationDraft) => void;
}

/**
 * Editor for one destination, as a modal.
 *
 * It used to render inline above a list that is now hundreds of rows long, so
 * pressing Edit on anything below the fold scrolled the form out of sight and
 * the admin had to scroll back up to reach the fields. A dialog keeps the
 * editor with the row that opened it, whatever the list length.
 *
 * The position is set on a map, not typed. A destination's coordinates decide
 * where the villas map flies when a visitor opens the card, and there is no
 * way to tell a right latitude from a wrong one by reading it — so the map is
 * the input: search for the place, or tap it, and the pin writes the
 * coordinates and the zoom back into the draft. The number fields stay
 * editable underneath for the case where an exact pair is already known.
 */
const VillaDestinationForm: React.FC<Props> = ({ draft, saving, onChange, onCancel, onSave }) => {
    const { t } = useTranslation(['admin']);
    const panelRef = useRef<HTMLDivElement>(null);
    const firstFieldRef = useRef<HTMLInputElement>(null);
    const set = (patch: Partial<DestinationDraft>) => onChange({ ...draft, ...patch });
    const { uploading, uploadError, handleFile } = useDestinationPhotoUpload(set);

    const pinnedLat = parseCoordinate(draft.lat);
    const pinnedLng = parseCoordinate(draft.lng);
    const isPinned = pinnedLat !== null && pinnedLng !== null;

    /**
     * Non-null exactly while the map is open, holding the zoom it opened at.
     *
     * One value rather than an `isMapOpen` flag beside a zoom, because the two
     * are never independent — and the opening zoom is deliberately a snapshot:
     * once the map is up it owns the zoom, so feeding the draft's value back in
     * on every wheel notch would fight the user for control of their own map.
     *
     * It starts open for a destination that has no pin yet, which is every
     * destination being created: that is the field the form exists to fill.
     */
    const [mapSession, setMapSession] = useState<{ zoom: number } | null>(() =>
        isPinned ? null : { zoom: parseZoom(draft.zoom) },
    );

    const toggleMap = () =>
        setMapSession(session => (session ? null : { zoom: parseZoom(draft.zoom) }));

    // Where the map opens: the existing pin, else the place if it happens to be
    // a city we hold coordinates for, else the middle of its country.
    const mapCentre = isPinned
        ? { lat: pinnedLat, lng: pinnedLng }
        : findCityCentre(draft.country, draft.name) ?? findCountryCentre(draft.country) ?? FALLBACK_CENTRE;

    // The shared validator, not a private copy — the same rules the save path
    // and the server apply (Claude.md: validation lives in validation.ts).
    const result = validateVillaDestination(draft);
    const problem = result.isValid ? null : result.error ?? null;


    /*
     * Focus the first field once, when the dialog opens — and only then.
     *
     * The empty dependency list is the whole point of this being its own
     * effect. It used to share one with the Escape listener, whose deps
     * include `onCancel`, and the parent passes that as an inline arrow: a new
     * identity on every render, and it re-renders on every keystroke because
     * the draft lives in its state. So each character typed re-ran the effect
     * and pulled the caret back to the Name field, whichever field was
     * actually being typed in.
     */
    useEffect(() => {
        firstFieldRef.current?.focus();
    }, []);

    // Escape closes, unless a save is already in flight.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !saving) onCancel();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onCancel, saving]);

    return createPortal(
        <div
            className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm sm:items-center"
            onMouseDown={e => {
                // Only a click that starts on the backdrop closes; a drag that
                // begins inside the panel and ends outside must not.
                if (e.target === e.currentTarget && !saving) onCancel();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="vd-modal-title"
                className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-lg"
            >
                <form onSubmit={e => { e.preventDefault(); if (!problem) onSave(draft); }}>
                    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                        <h3 id="vd-modal-title" className="text-base font-semibold text-gray-900">
                            {draft._id
                                ? t('admin:villaDestinations.editTitle', 'Edit destination')
                                : t('admin:villaDestinations.addTitle', 'Add destination')}
                        </h3>
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={saving}
                            aria-label={t('admin:villaDestinations.cancel', 'Cancel')}
                            className="rounded-lg p-2 text-gray-400 hover:bg-neutral-100 hover:text-gray-700 disabled:opacity-50"
                        >
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                            </svg>
                        </button>
                    </div>

                    <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
                        <DestinationIdentityFields draft={draft} set={set} firstFieldRef={firstFieldRef} />

                        <DestinationPositionSection
                            draft={draft}
                            set={set}
                            isPinned={isPinned}
                            mapSession={mapSession}
                            toggleMap={toggleMap}
                            mapCentre={mapCentre}
                        />

                        <div className="sm:w-40">
                            <label className={labelClass} htmlFor="vd-order">{t('admin:villaDestinations.order', 'Order')}</label>
                            <input id="vd-order" className={fieldClass} value={draft.displayOrder} onChange={e => set({ displayOrder: e.target.value })} inputMode="numeric" />
                        </div>

                        <DestinationPhotoSection draft={draft} set={set} uploading={uploading} uploadError={uploadError} handleFile={handleFile} />

                        <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input type="checkbox" checked={draft.isActive} onChange={e => set({ isActive: e.target.checked })} />
                            {t('admin:villaDestinations.active', 'Show on the home page')}
                        </label>

                        {problem && <p className="text-sm text-red-600" role="alert">{problem}</p>}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-neutral-200 disabled:opacity-50">
                            {t('admin:villaDestinations.cancel', 'Cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={saving || uploading || !!problem}
                            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                        >
                            {saving ? t('admin:villaDestinations.saving', 'Saving…') : t('admin:villaDestinations.save', 'Save')}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body,
    );
};

export default VillaDestinationForm;
