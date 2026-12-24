import React from 'react';
import { createPortal } from 'react-dom';
import type { Property } from '@/src/shared/types/models';
import ConfirmationModal from '@/src/shared/components/ui/ConfirmationModal';
import { useScheduleViewing } from '../hooks/schedule-viewing/useScheduleViewing';
import ViewingHeader from './schedule-viewing/ViewingHeader';
import ViewingErrorBanner from './schedule-viewing/ViewingErrorBanner';
import ViewingLoading from './schedule-viewing/ViewingLoading';
import ViewingNotConfigured from './schedule-viewing/ViewingNotConfigured';
import ViewingSuccess from './schedule-viewing/ViewingSuccess';
import ViewingDateTimeStep from './schedule-viewing/ViewingDateTimeStep';
import ViewingDetailsStep from './schedule-viewing/ViewingDetailsStep';
import ViewingConfirmStep from './schedule-viewing/ViewingConfirmStep';
import ViewingFooter from './schedule-viewing/ViewingFooter';

interface ScheduleViewingModalProps {
    property: Property;
    isOpen: boolean;
    onClose: () => void;
}

/**
 * Ask the owner for a viewing in three steps (date and time, contact details,
 * confirm), on the listing's viewing hours. The state is in
 * `useScheduleViewing`; the steps are their own components.
 */
const ScheduleViewingModal: React.FC<ScheduleViewingModalProps> = ({ property, isOpen, onClose }) => {
    const v = useScheduleViewing(property, isOpen, onClose);
    const { t, requestClose, error, loadingAvailability, availability, isSubmitted, step, showCloseConfirmation, setShowCloseConfirmation } = v;

    if (!isOpen) return null;

    return createPortal(
        <>
            <div
                className="fixed inset-0 z-[9990] flex items-end sm:items-center justify-center p-0 sm:p-4"
                role="dialog"
                aria-modal="true"
                aria-label={t('rental:viewing.title', 'Schedule a Viewing')}
            >
                {/* Backdrop */}
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={requestClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-lg w-full max-w-lg max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 fade-in duration-200">
                {/* Header */}
                <ViewingHeader v={v} />

                {/* Error banner */}
                {error && <ViewingErrorBanner v={v} />}

                {/* Content */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5">
                    {loadingAvailability ? <ViewingLoading v={v} />
                        : !availability?.enabled ? <ViewingNotConfigured v={v} />
                        : isSubmitted ? <ViewingSuccess v={v} />
                        : step === 'datetime' ? <ViewingDateTimeStep v={v} />
                        : step === 'details' ? <ViewingDetailsStep v={v} />
                        : <ViewingConfirmStep v={v} />}
                </div>

                {/* Footer Actions */}
                {!isSubmitted && !loadingAvailability && <ViewingFooter v={v} />}
            </div>
            </div>

            {/* Discard-changes confirmation. Rendered last so it paints above the
                viewing modal (both use a 9999-tier z-index). */}
            <ConfirmationModal
                isOpen={showCloseConfirmation}
                onClose={() => setShowCloseConfirmation(false)}
                onConfirm={() => { setShowCloseConfirmation(false); onClose(); }}
                title={t('rental:viewing.discardTitle', 'Discard Changes?')}
                message={t('rental:viewing.discardMessage', 'You have unsaved changes to your viewing request. Are you sure you want to close?')}
                confirmLabel={t('rental:viewing.discardConfirm', 'Discard')}
                cancelLabel={t('rental:viewing.discardCancel', 'Keep Editing')}
                type="danger"
                cancelPrimary
            />
        </>,
        document.body
    );
};

export default ScheduleViewingModal;
