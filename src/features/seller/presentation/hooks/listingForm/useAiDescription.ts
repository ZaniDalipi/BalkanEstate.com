/**
 * Filling the form in from the photos: the AI reads them (with the place, when
 * known) and suggests rooms, features, a description and photo tags. When it
 * fails the seller carries on by hand.
 */
import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { TFunction } from 'i18next';
import type { PropertyImageTag } from '@/src/shared/types/models';
import type { PropertyType } from '@/shared/types/property.types';
import { generateDescriptionFromImages, type LocationContext } from '@/src/infrastructure/ai/geminiService';
import { ALL_VALID_TAGS, type ImageData, type ListingData, type Step } from '../../../domain/listingForm';
import { MAX_IMAGES } from './useListingImages';

type Notify = (title: string, message: string) => void;

interface Options {
    images: ImageData[];
    listingData: ListingData;
    setListingData: Dispatch<SetStateAction<ListingData>>;
    selectedCountry: string;
    selectedCity: string;
    language: string;
    aiPropertyType: PropertyType;
    setStep: (step: Step) => void;
    flagMissingImages: () => void;
    scrollToTop: () => void;
    showError: Notify;
    showWarning: Notify;
    t: TFunction;
}

export const useAiDescription = (o: Options) => {
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGenerate = async () => {
        const { images, t } = o;
        if (images.length === 0) {
            o.flagMissingImages();
            o.showError(t('validation:imagesRequired'), t('newListing:validation.imagesRequired'));
            return;
        }
        o.scrollToTop();
        setIsGenerating(true);
        try {
            // Defensive cap: the backend rejects the whole multipart request if
            // it receives more files than it accepts.
            const imageFiles = images.map(img => img.file).filter((f): f is File => f !== null).slice(0, MAX_IMAGES);
            if (imageFiles.length === 0) {
                // Only photos already online: nothing new to read, go to the form.
                if (images.some(img => img.previewUrl)) {
                    setIsGenerating(false);
                    o.setStep('form');
                    return;
                }
                o.showError(t('newListing:errors.noNewImages'), t('newListing:errors.noNewImagesMessage'));
                setIsGenerating(false);
                return;
            }

            const { selectedCountry, selectedCity } = o;
            const address = o.listingData.streetAddress;
            const locationContext: LocationContext | undefined = (selectedCountry || selectedCity || address)
                ? { country: selectedCountry || undefined, city: selectedCity || undefined, address: address || undefined }
                : undefined;

            const result = await generateDescriptionFromImages(imageFiles, o.language, o.aiPropertyType, locationContext);
            const validTags = result.image_tags
                .filter(tagInfo => ALL_VALID_TAGS.includes(tagInfo.tag as PropertyImageTag))
                .map(tagInfo => ({ ...tagInfo, tag: tagInfo.tag as PropertyImageTag }));

            o.setListingData(prev => ({
                ...prev,
                bedrooms: result.bedrooms,
                bathrooms: result.bathrooms,
                livingRooms: result.living_rooms,
                sq_meters: result.sq_meters,
                year_built: result.year_built,
                parking_spots: result.parking_spots,
                specialFeatures: [...new Set([...result.amenities, ...result.key_features])],
                materials: result.materials,
                description: result.description,
                image_tags: validTags,
                propertyType: result.property_type,
                floorNumber: result.floor_number || 0,
                totalFloors: result.total_floors || 0,
            }));
            setIsGenerating(false);
            o.setStep('form');
            o.scrollToTop();
        } catch (e) {
            setIsGenerating(false);
            // 503: the AI service is off, or its monthly budget is spent.
            const { statusCode, details } = (e ?? {}) as { statusCode?: number; details?: { limit?: number; remaining?: number } };
            if (statusCode === 429) {
                // Too many requests, or this month's AI photos are used up; only the latter says how many are left.
                const photosLeft = typeof details?.limit === 'number'
                    ? `${t('newListing:errors.aiPhotosLeft', { remaining: details.remaining ?? 0, limit: details.limit, defaultValue: 'AI photos left this month: {{remaining}} of {{limit}}.' })} `
                    : '';
                o.showWarning(t('newListing:errors.aiLimitReached', 'AI Limit Reached'), `${photosLeft}${t('newListing:errors.continueManualEntry')}`);
            } else if (e instanceof Error && statusCode !== 503) {
                o.showWarning(t('newListing:errors.aiGenerationFailed'), `${e.message}. ${t('newListing:errors.continueManualEntry')}`);
            } else {
                o.showWarning(t('newListing:errors.aiTemporarilyUnavailable'), t('newListing:errors.continueManualEntry'));
            }
            // Allow user to continue with manual entry by going back to init
            o.setStep('init');
        }
    };

    return { isGenerating, handleGenerate };
};
