/**
 * The create/edit listing screen: which step shows (preview, success, loading,
 * the AI's first step or the form) around the state from `useListingForm`.
 * The sections live in ./listingForm.
 */
import React from 'react';
import { Property } from '@/src/shared/types/models';
import { PromotionSelector } from '@/src/features/promotions';
import Modal from '@/src/shared/components/ui/Modal';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import { handleFormEnterKey } from '@/src/shared/utils/formEnterKey';
import { useListingForm, type ListingPrefill } from '../hooks/useListingForm';
import MarketInsightsAnimation from './MarketInsightsAnimation';
import ListingSubmitOverlay from './ListingSubmitOverlay';
import ListingPreview from './ListingPreview';
import GeneratingOverlay from './listingForm/GeneratingOverlay';
import ListingSuccessStep from './listingForm/ListingSuccessStep';
import RestoredDraftNotice from './listingForm/RestoredDraftNotice';
import ListingFormHeader from './listingForm/ListingFormHeader';
import ListingRoleSection from './listingForm/ListingRoleSection';
import AiInitStep from './listingForm/AiInitStep';
import ListingFormStep from './listingForm/ListingFormStep';

const GeminiDescriptionGenerator: React.FC<{
    propertyToEdit: Property | null;
    /** Start a new listing from these values (e.g. an imported feed draft). */
    prefill?: ListingPrefill | null;
    /** A new listing's type when nothing else decides it. */
    initialListingType?: 'sale' | 'rent';
}> = ({ propertyToEdit, prefill, initialListingType = 'sale' }) => {
    const form = useListingForm(propertyToEdit, prefill, initialListingType);
    const { mode, step, setStep, listingData, previewProperty, leaveGuard } = form;
    const isEditing = !!propertyToEdit;

    if (step === 'preview' && previewProperty) {
        return (
            <>
                <FormLeaveGuard {...leaveGuard} />
                <ListingPreview
                    property={previewProperty}
                    isSubmitting={form.isSubmitting}
                    isCompressing={form.isCompressing}
                    isUploading={form.isUploading}
                    uploadProgress={form.uploadProgress}
                    wantToPromote={form.wantToPromote}
                    isEditing={isEditing}
                    onBack={form.handleBackToForm}
                    onPublish={form.handleSubmit}
                />
            </>
        );
    }

    // The payment step is a modal over the form (see the bottom).
    if (step === 'success') return <ListingSuccessStep isEdit={isEditing} />;

    if (step === 'loading') {
        return (
            <div className="text-center py-12 flex flex-col items-center min-h-[70vh]">
                <MarketInsightsAnimation
                    city={form.selectedCity}
                    country={form.selectedCountry || 'Serbia'}
                    propertyType={listingData.propertyType}
                />
            </div>
        );
    }

    return (
        <>
            <FormLeaveGuard {...leaveGuard} />
            <GeneratingOverlay open={form.isGenerating} />
            {/* Full-screen blurred overlay shown while the listing is being published */}
            <ListingSubmitOverlay
                isCompressing={form.isCompressing}
                isUploading={form.isUploading}
                isSubmitting={form.isSubmitting}
                uploadProgress={form.uploadProgress}
            />
            {/* noValidate: validation is handled in useListingForm so every missing
                field is highlighted at once instead of one native browser tooltip */}
            <form className="listing-form" noValidate onSubmit={form.handleSubmit} onKeyDown={handleFormEnterKey}>
                {form.restoredDraft && (
                    <RestoredDraftNotice expiresAt={form.restoredDraft.expiresAt} onDiscard={form.discardDraft} />
                )}
                <ListingFormHeader
                    listingData={listingData}
                    handleListingTypeChange={form.handleListingTypeChange}
                    mode={mode}
                    setMode={form.setMode}
                />

                {/* Role Selector - only show when user data is fully loaded */}
                {!isEditing && (
                    <ListingRoleSection
                        currentUser={form.currentUser}
                        isAuthenticating={form.isAuthenticating}
                        isLoadingUserData={form.isLoadingUserData}
                        selectedRole={form.selectedRole}
                        setSelectedRole={form.setSelectedRole}
                    />
                )}

                {mode === 'ai' && step === 'init' && <AiInitStep form={form} />}

                {(mode === 'manual' || (mode === 'ai' && step === 'form')) && (
                    <ListingFormStep form={form} isEditing={isEditing} listingId={propertyToEdit?.id} isPublished={propertyToEdit?.status === 'active'} />
                )}
            </form>

            {/* Promotion Selector Modal - shown when step is 'payment' */}
            <Modal
                isOpen={step === 'payment' && !!form.pendingPropertyData}
                onClose={form.handlePostWithoutPromotion}
                size="5xl"
                fullScreenBreakpoint="always"
            >
                <PromotionSelector
                    pendingPropertyData={form.pendingPropertyData!}
                    onPaymentSuccess={form.handlePromotionPaymentSuccess}
                    onSkip={form.handlePostWithoutPromotion}
                    onBack={() => setStep('form')}
                    isSubmitting={form.isSubmitting}
                    inModal={false}
                />
            </Modal>
        </>
    );
};

export default GeminiDescriptionGenerator;
