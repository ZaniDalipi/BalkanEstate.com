/**
 * The steps before a listing is sent: upload the new photos and floor plans
 * (stored as drafts until the listing exists), and work out the distances to
 * nearby places when the address is new.
 */
import type { Property, PropertyImage } from '@/src/shared/types/models';
import { uploadPropertyImages } from '@/src/features/properties';
import { calculatePropertyDistances } from '@/src/infrastructure/ai/geminiService';
import type { FloorPlanDraft, ImageData, ListingData } from '../../domain/listingForm';
import { listingFloorplanLevels, listingImageUrls, type ListingDistances } from '../../domain/listingPayload';
import { distancesOf, placeChanged, usableDistances, type ListingPlace } from '../../domain/listingSubmitRules';

const messageOf = (err: unknown): string | undefined => (err as { message?: string } | null)?.message || undefined;

/** Uploads the new photos in one request. `onUpload` brackets the request (not called when nothing is new). */
export const uploadListingPhotos = async (
    listingData: ListingData,
    images: ImageData[],
    onUpload: { start: () => void; done: () => void },
): Promise<{ ok: true; imageUrls: PropertyImage[] } | { ok: false; message?: string }> => {
    const files = images.filter(img => img.file !== null).map(img => img.file as File);
    if (files.length === 0) return { ok: true, imageUrls: listingImageUrls(listingData, images, []) };
    try {
        onUpload.start();
        const uploaded = await uploadPropertyImages(files);
        onUpload.done();
        return { ok: true, imageUrls: listingImageUrls(listingData, images, uploaded) };
    } catch (err) {
        return { ok: false, message: messageOf(err) };
    }
};

/** Uploads the new floor plans in one request, in order. */
export const uploadListingFloorplans = async (
    floorplans: FloorPlanDraft[],
    defaultLabel: (n: number) => string,
): Promise<{ ok: true; levels: { url: string; label: string }[] } | { ok: false; message?: string }> => {
    try {
        const files = floorplans.filter(f => f.file).map(f => f.file as File);
        const uploaded = files.length > 0 ? await uploadPropertyImages(files) : [];
        return { ok: true, levels: listingFloorplanLevels(floorplans, uploaded, defaultLabel) };
    } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : undefined };
    }
};

/**
 * Distances for the listing. An edit whose place is unchanged keeps the ones
 * it has. They are optional: when the service fails the listing goes without.
 */
export const listingDistances = async (before: Property | null, place: ListingPlace): Promise<ListingDistances> => {
    if (before && !placeChanged(before, place)) return distancesOf(before);
    try {
        const found = await calculatePropertyDistances(place.address, place.city, place.country, place.lat, place.lng);
        return usableDistances(found);
    } catch {
        return {};
    }
};
