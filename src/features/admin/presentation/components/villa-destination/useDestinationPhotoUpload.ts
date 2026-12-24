import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { uploadVillaDestinationImage } from '../../../data/villaDestinationAdminApi';
import type { DestinationDraft } from '../../../domain/villaDestinationDraft';

/** The photo upload of the destination editor: its progress, its error, and the handler. */
export function useDestinationPhotoUpload(set: (patch: Partial<DestinationDraft>) => void) {
    const { t } = useTranslation(['admin']);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);


    /**
     * Uploads straight into the draft rather than saving the row.
     *
     * The row-level button patches an existing destination immediately, which
     * cannot work here: a destination being created has no id yet. Holding the
     * returned URL in the draft means the photo is chosen and previewed before
     * the first save, and it is written with everything else.
     */
    const handleFile = async (file: File) => {
        setUploading(true);
        setUploadError(null);
        try {
            const form = new FormData();
            form.append('image', file);
            const data = await uploadVillaDestinationImage(form);
            // Their own picture now, so any inherited credit goes with the
            // photo it belonged to.
            set({ imageUrl: data.url, imagePublicId: data.publicId, imageCredit: '', imageCreditUrl: '' });
        } catch {
            setUploadError(t('admin:villaDestinations.uploadError', 'Photo upload failed'));
        } finally {
            setUploading(false);
        }
    };

    return { uploading, uploadError, handleFile };
}
