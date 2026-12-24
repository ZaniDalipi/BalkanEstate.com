/** Preview and submit, with the submit labelled by what it will do. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { Button } from '@/src/shared/components/ui/liquid-glass-button';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'handleGoToPreview' | 'isSubmitting' | 'isCompressing' | 'isUploading' | 'wantToPromote'> & {
    isEditing: boolean;
};

const ListingFormActions: React.FC<Props> = ({ handleGoToPreview, isSubmitting, isCompressing, isUploading, wantToPromote, isEditing }) => {
    const { t } = useTranslation(LISTING_NS);
    const submitLabel = isSubmitting ? t('seller:createListing.buttons.saving')
        : isEditing ? t('seller:createListing.buttons.updateListing')
            : wantToPromote ? t('seller:createListing.buttons.continueToPayment')
                : t('seller:createListing.buttons.publishListing');
    return (
        <>
            {/* Preview & Submit Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                <Button
                    type="button"
                    variant="accent"
                    size="lg"
                    onClick={handleGoToPreview}
                    disabled={isCompressing || isUploading}
                    className="font-bold w-full sm:w-auto rounded-xl"
                >
                    <SoftIcon name="eye" className="w-6 h-6" />
                    {t('seller:createListing.buttons.previewListing', 'Preview Listing')}
                </Button>
                <Button
                    type="submit"
                    variant="cool"
                    size="lg"
                    disabled={isSubmitting || isCompressing || isUploading}
                    className="font-bold w-full sm:w-auto rounded-xl"
                >
                    {submitLabel}
                </Button>
            </div>
            <SubmitShortcutHint className="mt-2 sm:text-right" />
        </>
    );
};

export default ListingFormActions;
