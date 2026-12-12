/**
 * The listing's photos in the form: how many more fit, their tags as photos
 * are added, removed and reordered, and their floor plan spots as plans change.
 */
import type { FloorplanSpot, PropertyImageTag } from '@/src/shared/types';
import { spotFloor } from '@/src/shared/utils/floorplans';
import type { ImageData, ListingData } from './listingForm';

type ImageTags = ListingData['image_tags'];

/** How many of the chosen files can be added, and whether some were left out. */
export const imageSlots = (current: number, chosen: number, max: number): { take: number; full: boolean; trimmed: boolean } => {
    const room = max - current;
    if (room <= 0) return { take: 0, full: true, trimmed: false };
    return { take: Math.min(chosen, room), full: false, trimmed: chosen > room };
};

/** Tags for photos appended after `start`: each starts as `other`. */
export const appendedImageTags = (tags: ImageTags, start: number, count: number): ImageTags => [
    ...tags,
    ...Array.from({ length: count }, (_, i) => ({ index: start + i, tag: 'other' })),
];

/** Tags after removing the photo at `removed`: later photos move up one. */
export const tagsWithoutImage = (tags: ImageTags, removed: number): ImageTags =>
    tags
        .filter(tag => tag.index !== removed)
        .map(tag => (tag.index > removed ? { ...tag, index: tag.index - 1 } : tag));

/**
 * Moves the photo at `from` to `to`. Each tag follows its photo (matched by
 * preview URL); a photo without a tag gets `other`.
 */
export const reorderImages = (
    images: ImageData[],
    tags: ImageTags,
    from: number,
    to: number,
): { images: ImageData[]; tags: { index: number; tag: PropertyImageTag }[] } => {
    const tagByIndex = new Map(tags.map(t => [t.index, t.tag]));
    const tagByUrl = new Map<string, string>();
    images.forEach((img, index) => {
        const tag = tagByIndex.get(index);
        if (tag) tagByUrl.set(img.previewUrl, tag);
    });

    const reordered = [...images];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);

    return {
        images: reordered,
        tags: reordered.map((img, index) => ({ index, tag: (tagByUrl.get(img.previewUrl) || 'other') as PropertyImageTag })),
    };
};

/** Every photo's floor plan spot at once (index-aligned with the photos). */
export const withPhotoSpots = (images: ImageData[], spots: (FloorplanSpot | undefined)[]): ImageData[] =>
    images.map((img, i) => {
        const { floorplanSpot: _old, ...rest } = img;
        return spots[i] ? { ...rest, floorplanSpot: spots[i] } : rest;
    });

/**
 * Photo spots are positions on one floor's plan. `map` gives each floor its
 * new number, or null when its plan is gone (the spot is dropped). Floor 0 is
 * stored without a floor number.
 */
export const remapPhotoSpots = (images: ImageData[], map: (floor: number) => number | null): ImageData[] =>
    images.map(img => {
        if (!img.floorplanSpot) return img;
        const next = map(spotFloor(img.floorplanSpot));
        const { floorplanSpot, ...rest } = img;
        if (next === null) return rest;
        const { floor: _f, ...spot } = floorplanSpot;
        return { ...rest, floorplanSpot: next > 0 ? { ...spot, floor: next } : spot };
    });

/** Floor numbers after removing floor `removed`: its spots go, later floors move down one. */
export const floorAfterRemoving = (removed: number) => (floor: number): number | null =>
    (floor === removed ? null : floor > removed ? floor - 1 : floor);

/** Floor plan formats a browser can show (HEIC/HEIF is converted to JPEG first). */
const FLOORPLAN_FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
/** Largest floor plan accepted before compression. */
export const MAX_FLOORPLAN_BYTES = 10 * 1024 * 1024;

/** Why a floor plan file can't be used, or null when it can. */
export const floorplanFileProblem = (file: { type: string; size: number }, isHeic: boolean): 'format' | 'size' | null => {
    if (!FLOORPLAN_FORMATS.includes(file.type) && !isHeic) return 'format';
    if (file.size > MAX_FLOORPLAN_BYTES) return 'size';
    return null;
};
