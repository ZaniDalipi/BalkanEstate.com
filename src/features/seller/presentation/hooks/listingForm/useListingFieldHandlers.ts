/** Change handlers for the form's plain fields. */
import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ListingData } from '../../../domain/listingForm';
import { withImageTag, withListingType, withPropertyField, withVisitDayToggled } from '../../../domain/listingFieldUpdates';

export const useListingFieldHandlers = (setListingData: Dispatch<SetStateAction<ListingData>>) => {
    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setListingData(prev => withPropertyField(prev, name, value, type === 'number'));
    }, [setListingData]);

    /** The price box keeps digits only. */
    const handlePriceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const digits = e.target.value.replace(/[^0-9]/g, '');
        setListingData(prev => ({ ...prev, price: digits === '' ? 0 : Number(digits) }));
    }, [setListingData]);

    const handleImageTagChange = useCallback((index: number, tag: string) => {
        setListingData(prev => ({ ...prev, image_tags: withImageTag(prev.image_tags, index, tag) }));
    }, [setListingData]);

    const handleListingTypeChange = useCallback((val: string) => {
        setListingData(prev => withListingType(prev, val as ListingData['listingType']));
    }, [setListingData]);

    const handleVisitAvailabilityChange = useCallback((patch: Partial<ListingData['visitAvailability']>) => {
        setListingData(prev => ({ ...prev, visitAvailability: { ...prev.visitAvailability, ...patch } }));
    }, [setListingData]);

    const handleVisitDayToggle = useCallback((day: number) => {
        setListingData(prev => withVisitDayToggled(prev, day));
    }, [setListingData]);

    return {
        handleInputChange, handlePriceChange, handleImageTagChange,
        handleListingTypeChange, handleVisitAvailabilityChange, handleVisitDayToggle,
    };
};
