/**
 * Fills the form from an existing listing: the one being edited, or the one a
 * new listing starts from (an imported feed listing).
 */
import { useEffect, useRef } from 'react';
import type { Property } from '@/src/shared/types/models';
import type { FloorPlanDraft, ImageData, ListingData, Mode, Step } from '../../../domain/listingForm';
import { floorplansFromProperty, imagesFromProperty, listingDataFromProperty } from '../../../domain/listingFromProperty';

interface Targets {
    setMode: (mode: Mode) => void;
    setStep: (step: Step) => void;
    setListingData: (data: ListingData) => void;
    restorePlace: (country: string, city: string) => void;
    setImages: (images: ImageData[]) => void;
    setFloorplans: (floorplans: FloorPlanDraft[]) => void;
    defaultFloorLabel: (n: number) => string;
}

export const useListingSeed = (seed: Property | null, targets: Targets) => {
    const targetsRef = useRef(targets);
    targetsRef.current = targets;

    useEffect(() => {
        if (!seed) return;
        const to = targetsRef.current;
        to.setMode('manual');
        to.setStep('form');
        to.setListingData(listingDataFromProperty(seed));
        to.restorePlace(seed.country || '', seed.city || '');
        to.setImages(imagesFromProperty(seed));
        to.setFloorplans(floorplansFromProperty(seed, to.defaultFloorLabel));
    }, [seed]);
};
