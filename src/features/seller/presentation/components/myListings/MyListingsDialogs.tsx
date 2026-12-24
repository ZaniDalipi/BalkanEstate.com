/** The My Listings dialogs: the open one comes from `useMyListingsDialogs`. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { PromotionModal } from '@/src/features/promotions';
import { VideoGenerator } from '@/src/features/videos';
import type { MyListingsDialog } from '../../hooks/myListings/useMyListingsDialogs';
import { ConfirmListingDialog } from './ConfirmListingDialog';
import { RentedUntilDialog } from './RentedUntilDialog';

interface Props {
    dialog: MyListingsDialog;
    agencyName?: string;
    onClose: () => void;
    onConfirm: () => void;
    onRentedUntil: (date: string) => void;
    /** A promotion was paid for, or a video made: the list reloads. */
    onChanged: () => void;
}

export const MyListingsDialogs: React.FC<Props> = ({ dialog, agencyName, onClose, onConfirm, onRentedUntil, onChanged }) => {
    const { t } = useTranslation(['rental', 'common', 'seller', 'account']);
    const common = { onClose, onConfirm, cancelLabel: t('common:cancel') };
    const toAgency = dialog.kind === 'reassign' && dialog.targetRole === 'agent';
    const promoted = dialog.kind === 'promote' ? dialog.property : null;
    const filmed = dialog.kind === 'video' ? dialog.property : null;

    return (
        <>
            <ConfirmListingDialog
                {...common}
                isOpen={dialog.kind === 'sold'}
                title={t('rental:status.markAsSold')}
                message={t('seller:listings.confirmSold', 'Are you sure you want to mark this property as sold? This action cannot be undone.')}
                confirmLabel={t('common:confirm')}
                confirmClassName="bg-primary hover:bg-primary"
            />
            <RentedUntilDialog
                isOpen={dialog.kind === 'rented'}
                until={dialog.kind === 'rented' ? dialog.until : ''}
                error={dialog.kind === 'rented' ? dialog.error : null}
                onUntil={onRentedUntil}
                onClose={onClose}
                onConfirm={onConfirm}
            />
            <ConfirmListingDialog
                {...common}
                isOpen={dialog.kind === 'available'}
                title={t('rental:status.markAsAvailable')}
                message={t('rental:status.markAsAvailableDesc')}
                confirmLabel={t('rental:status.markAsAvailable')}
                confirmClassName="bg-primary hover:bg-primary"
            />
            <ConfirmListingDialog
                {...common}
                isOpen={dialog.kind === 'reassign'}
                title={toAgency ? t('seller:myListings.moveToAgency', 'Move to Agency') : t('seller:myListings.moveToPrivate', 'Move to Private')}
                message={toAgency
                    ? (agencyName
                        ? t('seller:myListings.moveToAgencyConfirmNamed', 'Move this listing to "{{agency}}"? It will be shown under your agency with your agent details.', { agency: agencyName })
                        : t('seller:myListings.moveToAgencyConfirm', 'Move this listing to your agency? It will be shown with your agent details.'))
                    : t('seller:myListings.moveToPrivateConfirm', 'Move this listing back to your private seller profile? Agency details will be removed from it.')}
                confirmLabel={t('common:confirm')}
                confirmClassName="bg-primary hover:bg-primary"
            />
            <ConfirmListingDialog
                {...common}
                isOpen={dialog.kind === 'delete'}
                title={t('account:ui.myListings.deleteListing2', 'Delete Listing')}
                message={t('account:ui.myListings.areYouSureYouWant', 'Are you sure you want to delete this listing? This action cannot be undone and the property will be permanently removed.')}
                cancelLabel={t('account:ui.myListings.cancel', 'Cancel')}
                confirmLabel={t('account:ui.myListings.delete', 'Delete')}
                confirmClassName="bg-red-600 hover:bg-red-700"
            />
            {promoted && (
                <PromotionModal
                    isOpen
                    onClose={onClose}
                    propertyId={promoted.id}
                    propertyTitle={promoted.title || `${promoted.address}, ${promoted.city}`}
                    onSuccess={() => { onClose(); onChanged(); }}
                    isExtension={dialog.kind === 'promote' && dialog.extension}
                    currentTier={promoted.promotionTier as 'featured' | 'highlight' | 'premium' | undefined}
                    currentEndDate={promoted.promotionEndDate ? new Date(promoted.promotionEndDate) : undefined}
                />
            )}
            <Modal isOpen={filmed !== null} onClose={onClose} title="" maxWidth="max-w-2xl">
                {filmed && <VideoGenerator property={filmed} onVideoGenerated={onChanged} onClose={onClose} />}
            </Modal>
        </>
    );
};
