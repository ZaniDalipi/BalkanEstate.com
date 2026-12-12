/**
 * The listing's floor plans, one per floor (Floor 1, Floor 2, Attic…), in
 * order. Photo spots sit on a floor's plan, so replacing or removing a plan
 * moves or drops them.
 */
import { useCallback, useState } from 'react';
import type { TFunction } from 'i18next';
import imageCompression from 'browser-image-compression';
import { MAX_FLOORPLANS, MAX_FLOORPLAN_LABEL } from '@/shared/utils/validation';
import { convertToUploadableImage, isHeicFile, needsConversion } from '@/shared/utils/imageConversion';
import type { FloorPlanDraft } from '../../../domain/listingForm';
import { floorAfterRemoving, floorplanFileProblem } from '../../../domain/listingImages';

type Notify = (title: string, message: string) => void;

interface Options {
    remapSpots: (map: (floor: number) => number | null) => void;
    setIsCompressing: (busy: boolean) => void;
    showError: Notify;
    showWarning: Notify;
    t: TFunction;
}

const FLOORPLAN_COMPRESSION = {
    maxSizeMB: 0.5,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg' as const,
    initialQuality: 0.8,
};

export const useFloorPlans = ({ remapSpots, setIsCompressing, showError, showWarning, t }: Options) => {
    const [floorplans, setFloorplans] = useState<FloorPlanDraft[]>([]);

    const defaultLabel = useCallback(
        (n: number) => t('seller:createListing.floors.defaultLabel', 'Floor {{n}}', { n }),
        [t],
    );

    /**
     * Validate, convert (HEIC → JPEG) and compress one floor plan file.
     * Returns null, after telling the user why, when it can't be used.
     */
    const prepareFloorplanFile = useCallback(async (file: File): Promise<File | null> => {
        const problem = floorplanFileProblem(file, isHeicFile(file));
        if (problem === 'format') {
            showError(
                t('newListing:floorplan.invalidFormat', 'Invalid File Format'),
                t('newListing:floorplan.invalidFormatMessage', 'Please upload a valid image file (JPEG, PNG, WebP, GIF, HEIC, or SVG).'),
            );
            return null;
        }
        if (problem === 'size') {
            showError(
                t('newListing:floorplan.fileTooLarge', 'File Too Large'),
                t('newListing:floorplan.fileTooLargeMessage', 'Floor plan image must be under 10MB. Your file is {{size}}MB.', { size: (file.size / (1024 * 1024)).toFixed(1) }),
            );
            return null;
        }

        // Convert HEIC/HEIF to JPEG before the canvas-based compressor runs.
        const normalizedFile = await convertToUploadableImage(file);
        // Conversion failed and it's still HEIC — don't set a broken preview.
        if (needsConversion(normalizedFile)) {
            showError(
                t('newListing:floorplan.invalidFormat', 'Invalid File Format'),
                t('newListing:errors.heicConversionFailed', "We couldn't convert {{files}}. Please try re-saving it as JPEG or PNG and upload again.", { files: file.name }),
            );
            return null;
        }

        try {
            return await imageCompression(normalizedFile, FLOORPLAN_COMPRESSION);
        } catch {
            // Compression failed but the format is already browser-friendly.
            return normalizedFile;
        }
    }, [showError, t]);

    /** Add one floor per chosen file (Floor 1, Floor 2…). */
    const handleFloorplanImageChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (files.length === 0) return;
        const room = MAX_FLOORPLANS - floorplans.length;
        if (room <= 0) {
            showWarning(
                t('seller:createListing.floors.limitTitle', 'Floor plan limit reached'),
                t('seller:createListing.floors.limit', 'A listing can have up to {{max}} floor plans.', { max: MAX_FLOORPLANS }),
            );
            return;
        }
        setIsCompressing(true);
        try {
            const prepared: File[] = [];
            for (const file of files.slice(0, room)) {
                const ready = await prepareFloorplanFile(file);
                if (ready) prepared.push(ready);
            }
            setFloorplans(prev => [
                ...prev,
                ...prepared.map((file, i) => ({
                    file,
                    previewUrl: URL.createObjectURL(file),
                    label: defaultLabel(prev.length + i + 1),
                })),
            ]);
        } finally {
            setIsCompressing(false);
        }
    }, [floorplans.length, prepareFloorplanFile, setIsCompressing, showWarning, defaultLabel, t]);

    /** Swap one floor's plan image; photo spots on that floor no longer apply. */
    const replaceFloorplan = useCallback(async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setIsCompressing(true);
        try {
            const ready = await prepareFloorplanFile(file);
            if (!ready) return;
            setFloorplans(prev => prev.map((f, i) => (i === index ? { ...f, file: ready, previewUrl: URL.createObjectURL(ready) } : f)));
            remapSpots(floor => (floor === index ? null : floor));
        } finally {
            setIsCompressing(false);
        }
    }, [prepareFloorplanFile, remapSpots, setIsCompressing]);

    const removeFloorplan = useCallback((index: number) => {
        setFloorplans(prev => prev.filter((_, i) => i !== index));
        remapSpots(floorAfterRemoving(index));
    }, [remapSpots]);

    const renameFloorplan = useCallback((index: number, label: string) => {
        setFloorplans(prev => prev.map((f, i) => (i === index ? { ...f, label: label.slice(0, MAX_FLOORPLAN_LABEL) } : f)));
    }, []);

    return {
        floorplans, setFloorplans, defaultLabel,
        handleFloorplanImageChange, replaceFloorplan, removeFloorplan, renameFloorplan,
    };
};
