import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { validateCityShowcase } from '@/src/shared/utils/validation';
import type { CityDirectoryEntry } from '../../data/cityDirectoryApi';
import { buildCityPickerOptions } from '../../domain/cityShowcaseOptions';
import type { CityShowcaseDraft } from '../../domain/cityShowcaseDraft';
import { CITY_FIELD, CITY_LABEL } from './city-showcase-form/cityFieldProps';
import CityFormHeader from './city-showcase-form/CityFormHeader';
import CityPlaceFields from './city-showcase-form/CityPlaceFields';
import CityPhotoFields from './city-showcase-form/CityPhotoFields';
import CitySettingsFields from './city-showcase-form/CitySettingsFields';
import { useCityPhotoUpload } from './city-showcase-form/useCityPhotoUpload';
export { emptyCityDraft, type CityShowcaseDraft } from '../../domain/cityShowcaseDraft';

interface Props {
    draft: CityShowcaseDraft;
    saving: boolean;
    onChange: (draft: CityShowcaseDraft) => void;
    onCancel: () => void;
    onSave: (draft: CityShowcaseDraft) => void;
    /** Stores the file and resolves with where it landed. */
    onUploadImage: (file: File) => Promise<{ url: string; publicId: string }>;
    /** Known (city, country) pairs — from the market-data directory and the
     *  gallery's own rows — merged into the canonical list for the city field. */
    citySuggestions: CityDirectoryEntry[];
    /** The panels that already exist, so this one cannot duplicate them. */
    existingPanels: ReadonlyArray<{ _id: string; city: string; country: string }>;
}

/**
 * Create/edit form for one city panel, always shown as a modal.
 *
 * Country is a closed `<select>` — this app already treats a fixed 10-country
 * Balkan list as canonical everywhere else (search filters, the agents page),
 * so letting this one field free-type it was the one way to introduce a
 * country a typo-checked pair could never match. City stays free-text, wired
 * to a `<datalist>`: it can't be a closed list the way country is, because the
 * whole point of this gallery is showing places nobody has entered yet, but
 * the datalist means typing "Podgorica" for a city already on record
 * autocompletes instead of risking "Podgorica " with a trailing space becoming
 * a second, silently duplicate entry.
 *
 * What that datalist offers is the canonical country/city list — the same one
 * the create-listing form gives a seller — merged with the names only the
 * database knows, minus every city another panel already uses. A city already
 * in the gallery is therefore not offered a second time, and picking one that
 * is (by typing it) fails validation with the reason rather than creating a
 * duplicate panel that competes with the first for the same slot.
 *
 * The photo is uploaded from inside the form rather than from the row list,
 * which is the one structural difference from the villa-destination form: a
 * panel cannot be saved without a photo, so a new panel has to be able to get
 * one before it exists as a row. The upload therefore writes into the draft,
 * and the draft is what gets saved.
 *
 * Rendered through a portal into `document.body`, not in place. Any ancestor
 * carrying a transform — even an identity one — is a CSS containing block for
 * its `position: fixed` descendants. Left in place, this modal's
 * "centered" position would be centered inside that (tall, scrollable) page
 * wrapper instead of the actual viewport, so scrolling down a long city list
 * before opening it could put the modal partly or fully off-screen.
 * `document.body` carries no such transform, so a portal keeps it pinned to
 * the viewport regardless of scroll position or which page it was opened from.
 */
const CityShowcaseForm: React.FC<Props> = ({
    draft, saving, onChange, onCancel, onSave, onUploadImage, citySuggestions, existingPanels,
}) => {
    const { t } = useTranslation(['admin']);

    // The same rules the save path and the server apply, so a problem — a
    // missing photo or a city already on the home page — reads as a sentence
    // here instead of arriving as a 400 after a round trip.
    const problem = validateCityShowcase({
        city: draft.city,
        country: draft.country,
        searchQuery: draft.searchQuery,
        imageUrl: draft.imageUrl,
        displayOrder: draft.displayOrder,
        existingPanels,
        panelId: draft._id,
    });

    // What this country still has to offer: the canonical cities plus any name
    // only the database knows, minus the ones other panels hold.
    const { available: cityOptions, taken: takenCities } = useMemo(
        () => buildCityPickerOptions({
            country: draft.country,
            known: citySuggestions,
            used: existingPanels,
            current: draft.city,
        }),
        [citySuggestions, existingPanels, draft.country, draft.city],
    );

    const set = (patch: Partial<CityShowcaseDraft>) => onChange({ ...draft, ...patch });
    const { uploading, uploadError, handleFile } = useCityPhotoUpload(onUploadImage, set);

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-lg">
                <CityFormHeader isEditing={Boolean(draft._id)} onCancel={onCancel} />

                <form
                    onSubmit={e => { e.preventDefault(); if (problem.isValid) onSave(draft); }}
                    className="flex-1 space-y-4 overflow-y-auto p-6"
                >
                    <CityPlaceFields draft={draft} set={set} cityOptions={cityOptions} takenCities={takenCities} />

                    <div>
                        <label className={CITY_LABEL} htmlFor="cs-query">{t('admin:cityShowcase.searchQuery', 'Search term')}</label>
                        <input id="cs-query" className={CITY_FIELD} value={draft.searchQuery} onChange={e => set({ searchQuery: e.target.value })} maxLength={80} />
                        <p className="mt-1 text-[11px] text-gray-400">
                            {t('admin:cityShowcase.searchQueryHint', 'Sent to the search page when a visitor opens this panel.')}
                        </p>
                    </div>

                    <CityPhotoFields draft={draft} set={set} uploading={uploading} uploadError={uploadError} onFile={handleFile} />

                    <CitySettingsFields draft={draft} set={set} />

                    {!problem.isValid && <p className="text-sm text-red-600">{problem.error}</p>}

                    <div className="flex gap-2 border-t border-gray-200 pt-4">
                        <button
                            type="submit"
                            disabled={saving || uploading || !problem.isValid}
                            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                        >
                            {saving ? t('admin:cityShowcase.saving', 'Saving…') : t('admin:cityShowcase.save', 'Save')}
                        </button>
                        <button type="button" onClick={onCancel} className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-neutral-200">
                            {t('admin:cityShowcase.cancel', 'Cancel')}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body,
    );
};

export default CityShowcaseForm;
