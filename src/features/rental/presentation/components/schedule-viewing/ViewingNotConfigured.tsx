import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** The owner has not set up online viewings. */
const ViewingNotConfigured: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, onClose } = v;
    return (
        <div className="text-center py-8">
            <SoftIcon name="calendar" className="w-14 h-14 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-neutral-800 mb-1">
                {t('rental:viewing.notConfigured', 'Online Scheduling Not Available')}
            </h3>
            <p className="text-sm text-neutral-500 max-w-xs mx-auto">
                {t('rental:viewing.notConfiguredDesc', 'The property owner hasn\'t set up online visit scheduling. Please contact them directly to arrange a viewing.')}
            </p>
            <button
                onClick={onClose}
                className="mt-5 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-all"
            >
                {t('rental:viewing.understood', 'Got it')}
            </button>
        </div>
    );
};

export default ViewingNotConfigured;
