import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { AdminVillaDestination } from '../../../data/villaDestinationAdminApi';
import { type DestinationDraft, draftFromRow } from '../../../domain/villaDestinationDraft';

/** One destination: its thumbnail, facts, and photo, edit and delete. */
const DestinationRow: React.FC<{
  row: AdminVillaDestination;
  uploadingId: string | null;
  handleUpload: (row: AdminVillaDestination, file: File) => void;
  setEditing: (draft: DestinationDraft) => void;
  handleDelete: (row: AdminVillaDestination) => void;
}> = ({ row, uploadingId, handleUpload, setEditing, handleDelete }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
        <div className="h-16 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-neutral-100">
            {row.imageUrl && (
                // Thumbnail-sized, not the full upload: the
                // box is 48×64 and this list is dozens of
                // rows long, so serving the originals here
                // would pull tens of megabytes.
                <img
                    src={optimizeImageUrl(row.imageUrl, { width: 96, height: 128, crop: 'fill', gravity: 'auto' }) || row.imageUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                />
            )}
        </div>
        <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-gray-900">
                {row.name}
                {!row.isActive && (
                    <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                        {t('admin:villaDestinations.hidden', 'Hidden')}
                    </span>
                )}
            </p>
            <p className="truncate text-sm text-gray-500">
                {row.country} · {t('admin:villaDestinations.searches', 'searches')} “{row.query}”
            </p>
            <p className="truncate text-xs text-gray-400">
                {row.lat.toFixed(4)}, {row.lng.toFixed(4)} {t('admin:ui.villaDestinationsManager.zoom', '· zoom')} {row.zoom}
                {!row.imageUrl && row.imageCity ? ` · ${t('admin:villaDestinations.usingCityPhoto', 'using {{city}} photo', { city: row.imageCity })}` : ''}
            </p>
        </div>
        <div className="flex flex-shrink-0 flex-col gap-1.5">
            <label className="cursor-pointer rounded-lg bg-neutral-100 px-3 py-1.5 text-center text-xs font-semibold text-gray-700 hover:bg-neutral-200">
                {uploadingId === row._id
                    ? t('admin:villaDestinations.uploading', 'Uploading…')
                    : t('admin:villaDestinations.replacePhoto', 'Photo')}
                <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingId === row._id}
                    onChange={e => {
                        const file = e.target.files?.[0];
                        e.target.value = ''; // allow re-picking the same file
                        if (file) handleUpload(row, file);
                    }}
                />
            </label>
            <button
                onClick={() => setEditing(draftFromRow(row))}
                className="rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-neutral-200"
            >
                {t('admin:villaDestinations.edit', 'Edit')}
            </button>
            <button
                onClick={() => handleDelete(row)}
                className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
            >
                {t('admin:villaDestinations.delete', 'Delete')}
            </button>
        </div>
    </div>
  );
};

export default DestinationRow;
