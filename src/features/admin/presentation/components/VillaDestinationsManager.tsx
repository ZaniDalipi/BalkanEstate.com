import React from 'react';
import { useTranslation } from 'react-i18next';
import VillaDestinationForm from './VillaDestinationForm';
import { emptyDraft } from '../../domain/villaDestinationDraft';
import { useVillaDestinationsAdmin } from '../hooks/useVillaDestinationsAdmin';
import DestinationsHeader from './villa-destinations/DestinationsHeader';
import DestinationRow from './villa-destinations/DestinationRow';

/**
 * Curates the places shown in the home-page villa corridor.
 *
 * The photo matters most here: destinations that are regions rather than
 * seeded cities (Jezerc, Brezovica, Rugova…) fall back to a nearby city's
 * picture, which is approximate by design. Uploading a real photo here is
 * what makes the card accurate.
 */
const VillaDestinationsManager: React.FC = () => {
    const { t } = useTranslation(['admin']);
    const {
        rows, loading, loadError, saving, importing, missingCount, error, notice, editing, setEditing, uploadingId,
        handleSave, handleDelete, handleImport, closeEditor, handleUpload,
    } = useVillaDestinationsAdmin();

    return (
        <div className="space-y-4">
            <DestinationsHeader importing={importing} handleImport={handleImport} onAdd={() => setEditing(emptyDraft(rows.length))} />


            {/* The corridor card is a fixed portrait shape, so say so here
                rather than letting a curator find out by uploading a
                landscape photo and seeing its sides cropped away. */}
            <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                {t('admin:villaDestinations.photoSpec', 'Card photos are portrait, 18:25 — upload 2200 × 3056 or as close as you have. Anything smaller still works but is stretched to fit large cards; anything larger is stored at 2200 wide. Other shapes are cropped, never squashed.')}
            </p>

            {/* Without this, destinations added in a release stay invisible
                here until somebody happens to press Import again. */}
            {!loading && missingCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <span>
                        {t('admin:villaDestinations.newAvailable', '{{count}} new built-in destination(s) are not in the database yet.', { count: missingCount })}
                    </span>
                    <button
                        onClick={handleImport}
                        disabled={importing}
                        className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
                    >
                        {importing
                            ? t('admin:villaDestinations.importing', 'Importing…')
                            : t('admin:villaDestinations.importNew', 'Import them')}
                    </button>
                </div>
            )}

            {(error || loadError) && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
                    {error ?? loadError}
                </div>
            )}
            {notice && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

            {editing && (
                <VillaDestinationForm
                    draft={editing}
                    saving={saving}
                    onChange={setEditing}
                    onCancel={closeEditor}
                    onSave={handleSave}
                />
            )}

            {loading ? (
                <div className="py-12 text-center">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-[var(--color-villa-gold)]" />
                </div>
            ) : rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 py-12 text-center text-sm text-gray-500">
                    <p>{t('admin:villaDestinations.empty', 'No destinations yet — the home page is using its built-in list.')}</p>
                    <p className="mt-1 text-xs text-gray-400">
                        {t('admin:villaDestinations.emptyHint', 'Press “Import built-in places” above to bring in the fourteen shipped destinations, then edit them here.')}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {rows.map(row => (
                        <DestinationRow
                            key={row._id}
                            row={row}
                            uploadingId={uploadingId}
                            handleUpload={handleUpload}
                            setEditing={setEditing}
                            handleDelete={handleDelete}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default VillaDestinationsManager;
