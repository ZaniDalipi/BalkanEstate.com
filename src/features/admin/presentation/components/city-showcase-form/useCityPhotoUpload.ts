import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Uploading the panel photo from inside the form: busy while it runs, then
 * hands the stored url and id on, or keeps the server's reason.
 */
export function useCityPhotoUpload(
    onUploadImage: (file: File) => Promise<{ url: string; publicId: string }>,
    onUploaded: (image: { imageUrl: string; imagePublicId: string }) => void,
) {
    const { t } = useTranslation(['admin']);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const handleFile = async (file: File) => {
        setUploading(true);
        setUploadError(null);
        try {
            const { url, publicId } = await onUploadImage(file);
            onUploaded({ imageUrl: url, imagePublicId: publicId });
        } catch (err) {
            // The server distinguishes "not an image" from "too large" from a
            // failed store; show what it said rather than one blanket message.
            setUploadError(err instanceof Error ? err.message : t('admin:cityShowcase.uploadError', 'Photo upload failed'));
        } finally {
            setUploading(false);
        }
    };

    return { uploading, uploadError, handleFile: (file: File) => { void handleFile(file); } };
}
