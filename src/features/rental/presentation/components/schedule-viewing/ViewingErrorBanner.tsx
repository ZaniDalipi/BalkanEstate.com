import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** The error above the content, dismissible. */
const ViewingErrorBanner: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, error, setError } = v;
    return (
            <div className="mx-5 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <SoftIcon name="warning" className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
                <button onClick={() => setError('')} className="ml-auto text-red-400 hover:text-red-600">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
    );
};

export default ViewingErrorBanner;
