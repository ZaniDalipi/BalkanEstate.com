import React from 'react';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** While the viewing hours load. */
const ViewingLoading: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t } = v;
    return (
        <div className="py-12 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-neutral-500">{t('rental:viewing.loadingAvailability', 'Loading availability...')}</p>
        </div>
    );
};

export default ViewingLoading;
