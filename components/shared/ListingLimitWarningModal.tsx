import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';
import { SoftIcon } from '@/src/shared/illustrations';

interface ListingLimitWarningModalProps {
    isOpen: boolean;
    onClose: () => void;
    tierName?: string; // e.g., "Free", "Pro Monthly", "Pro Yearly"
    listingLimit?: number; // The actual limit for this tier
    isSubscriber?: boolean; // Paid plans count per month
    onViewPlans: () => void;
}

const ListingLimitWarningModal: React.FC<ListingLimitWarningModalProps> = ({
    isOpen,
    onClose,
    tierName = 'Free',
    listingLimit = 3,
    isSubscriber = false,
    onViewPlans,
}) => {
    const { t } = useTranslation(['modals', 'common']);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="">
            <div className="text-center p-4 sm:p-6">
                <SoftIcon name="warning" className="w-16 h-16 mx-auto mb-4" />

                {/* Title */}
                <h3 className="text-2xl font-bold text-neutral-800 mb-3">
                    {t('listingLimit.title')}
                </h3>

                {/* Message - Dynamic based on tier */}
                <p className="text-neutral-600 mb-4">
                    {isSubscriber
                        ? t('listingLimit.messageMonthly', "You've used all {{limit}} listings in your {{tierName}} plan this month.", { tierName, limit: listingLimit })
                        : t('listingLimit.messageDynamic', { tierName, limit: listingLimit })}
                </p>

                {/* Draft saved notice */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-6">
                    <p className="text-sm text-green-700 flex items-center justify-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {t('listingLimit.draftSaved')}
                    </p>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button
                        type="button"
                        onClick={onViewPlans}
                        className="min-h-[44px] flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg transition-colors"
                    >
                        {t('listingLimit.viewPlans', 'View plans')}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] flex-1 px-6 py-3 bg-neutral-100 text-neutral-700 font-semibold rounded-lg hover:bg-neutral-200 transition-colors"
                    >
                        {t('listingLimit.maybeLater')}
                    </button>
                </div>

                {/* Small note */}
                <p className="text-xs text-neutral-500 mt-4">
                    {t('listingLimit.draftNote')}
                </p>
            </div>
        </Modal>
    );
};

export default ListingLimitWarningModal;
