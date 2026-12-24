/**
 * The listing's photos: adding (converted and compressed on the device),
 * removing, reordering by drag and drop, and their floor plan spots.
 */
import { useCallback, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { TFunction } from 'i18next';
import imageCompression from 'browser-image-compression';
import type { FloorplanSpot } from '@/src/shared/types/models';
import { convertToUploadableImage, needsConversion } from '@/shared/utils/imageConversion';
import { FILE_LIMITS } from '@/src/shared/constants/app.constants';
import type { ImageData, ListingData } from '../../../domain/listingForm';
import {
    appendedImageTags, imageSlots, remapPhotoSpots, reorderImages, tagsWithoutImage, withPhotoSpots,
} from '../../../domain/listingImages';

/**
 * Maximum images a listing can carry. The backend applies the same cap to both
 * /api/properties/upload-images and /api/ai/generate-description; exceeding it
 * makes multer abort the multipart request with "Unexpected field".
 */
export const MAX_IMAGES = FILE_LIMITS.MAX_IMAGES_PER_PROPERTY;

const PHOTO_COMPRESSION = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg', // Convert to JPEG for better compression
    initialQuality: 0.8,
};

type Notify = (title: string, message: string) => void;

interface Options {
    listingData: ListingData;
    setListingData: Dispatch<SetStateAction<ListingData>>;
    showWarning: Notify;
    showError: Notify;
    t: TFunction;
}

/** Converts (HEIC → JPEG) and compresses the photos; the ones that can't be read are named. */
const preparePhotos = async (files: File[]): Promise<{ ready: ImageData[]; failed: string[] }> => {
    const ready: ImageData[] = [];
    const failed: string[] = [];
    for (const file of files) {
        // The canvas-based compressor can't decode HEIC/HEIF, so convert first.
        const normalized = await convertToUploadableImage(file);
        // Still HEIC means the decoder failed: browsers can't show it, so it is
        // skipped and reported rather than uploaded broken.
        if (needsConversion(normalized)) {
            failed.push(file.name);
            continue;
        }
        let prepared: File = normalized;
        try {
            prepared = await imageCompression(normalized, PHOTO_COMPRESSION);
        } catch {
            // Compression failed but the format is already browser-friendly.
        }
        ready.push({ file: prepared, previewUrl: URL.createObjectURL(prepared) });
    }
    return { ready, failed };
};

export const useListingImages = ({ listingData, setListingData, showWarning, showError, t }: Options) => {
    const [images, setImages] = useState<ImageData[]>([]);
    const [isCompressing, setIsCompressing] = useState(false);
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    const handleImageChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        // Cancelling the file picker keeps the photos already chosen.
        if (!e.target.files || e.target.files.length === 0) {
            e.target.value = '';
            return;
        }
        const files = Array.from(e.target.files);
        const slots = imageSlots(images.length, files.length, MAX_IMAGES);
        if (slots.full) {
            showWarning(t('newListing:imageUpload.maxImages', { count: MAX_IMAGES }), t('newListing:errors.removeImagesFirst'));
            e.target.value = '';
            return;
        }
        if (slots.trimmed) {
            showWarning(t('newListing:imageUpload.maxImages', { count: MAX_IMAGES }), t('newListing:errors.onlyMoreImages', { count: slots.take }));
        }

        setIsCompressing(true);
        try {
            const { ready, failed } = await preparePhotos(files.slice(0, slots.take));
            if (failed.length > 0) {
                showError(
                    t('newListing:errors.imageProcessingFailed', 'Image Processing Failed'),
                    t('newListing:errors.heicConversionFailed', "We couldn't convert {{files}}. Please try re-saving it as JPEG or PNG and upload again.", { files: failed.join(', ') }),
                );
            }
            // New photos always go after the ones already chosen, tagged `other`.
            setImages(prev => {
                const start = prev.length;
                setListingData(data => ({ ...data, image_tags: appendedImageTags(data.image_tags, start, ready.length) }));
                return [...prev, ...ready];
            });
        } catch {
            showError(t('newListing:errors.imageProcessingFailed'), t('newListing:errors.failedToProcessImages'));
        } finally {
            setIsCompressing(false);
            // Reset input so the same files can be selected again if needed
            e.target.value = '';
        }
    }, [images, setListingData, showWarning, showError, t]);

    const removeImage = useCallback((index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
        setListingData(prev => ({ ...prev, image_tags: tagsWithoutImage(prev.image_tags, index) }));
    }, [setListingData]);

    const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
        dragItem.current = index;
        e.currentTarget.style.opacity = '0.5';
    }, []);

    const handleDragEnter = useCallback((_e: React.DragEvent<HTMLDivElement>, index: number) => {
        dragOverItem.current = index;
    }, []);

    const handleDrop = useCallback(() => {
        const from = dragItem.current;
        const to = dragOverItem.current;
        if (from === null || to === null || from === to) return;
        const next = reorderImages(images, listingData.image_tags, from, to);
        setImages(next.images);
        setListingData(prev => ({ ...prev, image_tags: next.tags }));
    }, [images, listingData.image_tags, setListingData]);

    const handleDragEnd = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.currentTarget.style.opacity = '1';
        dragItem.current = null;
        dragOverItem.current = null;
    }, []);

    /** Set every photo's floor plan spot at once (index-aligned with images). */
    const setPhotoSpots = useCallback((spots: (FloorplanSpot | undefined)[]) => {
        setImages(prev => withPhotoSpots(prev, spots));
    }, []);

    const remapSpots = useCallback((map: (floor: number) => number | null) => {
        setImages(prev => remapPhotoSpots(prev, map));
    }, []);

    return {
        images, setImages, isCompressing, setIsCompressing,
        handleImageChange, removeImage,
        handleDragStart, handleDragEnter, handleDragEnd, handleDrop,
        setPhotoSpots, remapSpots,
    };
};
