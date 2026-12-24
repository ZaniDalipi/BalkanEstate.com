/** The listing form itself (manual entry, or after the AI filled it in). */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ManageOpenHouses, OpenHouseDraftFields } from '@/src/features/open-houses';
import { AuctionFields } from '@/src/features/auctions';
import { getCurrencySymbol } from '@/src/shared/utils/currency';
import { fieldAnchorId } from '../../../domain/listingValidation';
import ListingFormFields from '../ListingFormFields';
import ListingPropertyFeatures from '../ListingPropertyFeatures';
import ListingImageUpload from '../ListingImageUpload';
import { inputBaseClasses, errorFieldClasses } from '../form/listingFormStyles';
import { FieldError, RequiredMark } from '../form/ListingFormControls';
import RentalFields from './RentalFields';
import VisitAvailabilityFields from './VisitAvailabilityFields';
import MediaUrlFields from './MediaUrlFields';
import PromotionOptIn from './PromotionOptIn';
import ValidationSummary from './ValidationSummary';
import ListingFormActions from './ListingFormActions';
import { LISTING_NS, type ListingFormState } from './listingFormState';

const ListingFormStep: React.FC<{
    form: ListingFormState;
    isEditing: boolean;
    listingId?: string;
    /** The listing being edited is published (open houses are managed live then). */
    isPublished?: boolean;
}> = ({ form, isEditing, listingId, isPublished = false }) => {
    const { t } = useTranslation(LISTING_NS);
    const { listingData, setListingData, fieldErrors, handleInputChange } = form;
    return (
        <div className="space-y-8 animate-fade-in">
            <ListingFormFields
                listingData={listingData}
                setListingData={setListingData}
                selectedCountry={form.selectedCountry}
                selectedCity={form.selectedCity}
                availableCities={form.availableCities}
                handleCountryChange={form.handleCountryChange}
                handleCityChange={form.handleCityChange}
                handleInputChange={handleInputChange}
                handlePriceChange={form.handlePriceChange}
                handleMapLocationChange={form.handleMapLocationChange}
                handleMapAddressChange={form.handleMapAddressChange}
                getZoomLevel={form.getZoomLevel}
                cityData={form.cityData}
                fieldErrors={fieldErrors}
                listingId={listingId}
            />

            <ListingPropertyFeatures
                listingData={listingData}
                setListingData={setListingData}
                handleInputChange={handleInputChange}
                fieldErrors={fieldErrors}
            />

            {/* ===== Rental-Specific Fields (only shown when listingType is 'rent') ===== */}
            {listingData.listingType === 'rent' && (
                <RentalFields
                    listingData={listingData}
                    setListingData={setListingData}
                    currencySymbol={getCurrencySymbol(form.selectedCountry)}
                    fieldErrors={fieldErrors}
                />
            )}

            {/* ===== Visit Availability (for all listing types) ===== */}
            <VisitAvailabilityFields
                availability={listingData.visitAvailability}
                handleVisitAvailabilityChange={form.handleVisitAvailabilityChange}
                handleVisitDayToggle={form.handleVisitDayToggle}
                error={fieldErrors.visitAvailability}
            />

            {/* ===== Auction (optional, new and edited listings) ===== */}
            <AuctionFields
                value={form.auctionForm}
                onChange={form.setAuctionForm}
                error={form.auctionError}
                serverError={fieldErrors.auction}
            />

            {/* ===== Open house (optional): planned with the new listing, or managed live on a published one ===== */}
            {!isEditing ? (
                <OpenHouseDraftFields
                    value={form.openHouseDrafts}
                    onChange={form.setOpenHouseDrafts}
                    error={fieldErrors.openHouses}
                />
            ) : isPublished && listingId && (
                <div className="rounded-xl border border-neutral-200 bg-white px-4 pb-2 [&>div]:border-t-0">
                    <ManageOpenHouses propertyId={listingId} />
                </div>
            )}

            {/* Description */}
            <fieldset id={fieldAnchorId('description')}>
                <label htmlFor="description" className={`block text-sm font-medium mb-1 ${fieldErrors.description ? 'text-red-600' : 'text-gray-500'}`}>
                    {t('seller:createListing.fields.description')}<RequiredMark />
                </label>
                <textarea id="description" name="description" value={listingData.description} onChange={handleInputChange} className={`${inputBaseClasses} h-48 ${fieldErrors.description ? errorFieldClasses : ''}`} required aria-invalid={!!fieldErrors.description} />
                <FieldError message={fieldErrors.description} />
            </fieldset>

            <ListingImageUpload
                imagesError={fieldErrors.images}
                images={form.images}
                imageTags={listingData.image_tags}
                floorplans={form.floorplans}
                handleImageChange={form.handleImageChange}
                handleFloorplanImageChange={form.handleFloorplanImageChange}
                removeImage={form.removeImage}
                handleDragStart={form.handleDragStart}
                handleDragEnter={form.handleDragEnter}
                handleDragEnd={form.handleDragEnd}
                handleDrop={form.handleDrop}
                handleImageTagChange={form.handleImageTagChange}
                removeFloorplan={form.removeFloorplan}
                renameFloorplan={form.renameFloorplan}
                replaceFloorplan={form.replaceFloorplan}
                setPhotoSpots={form.setPhotoSpots}
            />

            <MediaUrlFields
                virtualTour360Url={listingData.virtualTour360Url}
                tourUrl={listingData.tourUrl}
                handleInputChange={handleInputChange}
            />

            {/* Promotion Option */}
            {!isEditing && <PromotionOptIn wantToPromote={form.wantToPromote} setWantToPromote={form.setWantToPromote} />}

            <ValidationSummary fieldErrors={fieldErrors} />

            <ListingFormActions
                handleGoToPreview={form.handleGoToPreview}
                isSubmitting={form.isSubmitting}
                isCompressing={form.isCompressing}
                isUploading={form.isUploading}
                wantToPromote={form.wantToPromote}
                isEditing={isEditing}
            />
        </div>
    );
};

export default ListingFormStep;
