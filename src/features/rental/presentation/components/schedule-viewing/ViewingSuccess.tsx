import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatTime12h } from '../../../domain/viewingSchedule';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** Sent: the date and time, add to calendar, done. */
const ViewingSuccess: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, email, formattedDate, selectedTime, handleDownloadCalendar, onClose } = v;
    return (
        <div className="text-center py-6">
            <SoftIcon name="check" className="w-16 h-16 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-neutral-800 mb-1">
                {t('rental:viewing.requestSent', 'Viewing Request Sent!')}
            </h3>
            <p className="text-sm text-neutral-500 mb-1">
                {t('rental:viewing.requestSentDesc', 'The property owner will confirm your viewing shortly.')}
            </p>
            <p className="text-xs text-neutral-400 mb-4">
                {t('rental:viewing.emailSent', 'A confirmation email has been sent to')} <span className="font-medium text-neutral-600">{email}</span>
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 rounded-lg text-sm text-blue-700 font-medium mb-4">
                <SoftIcon name="calendar" className="w-5 h-5 flex-shrink-0" />
                {formattedDate} at {formatTime12h(selectedTime)}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
                <button
                    onClick={handleDownloadCalendar}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white border border-neutral-200 hover:border-blue-300 text-neutral-700 text-sm font-medium rounded-lg transition-all hover:bg-blue-50"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {t('rental:viewing.addToCalendar', 'Add to Calendar')}
                </button>
                <button
                    onClick={onClose}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-all"
                >
                    {t('rental:viewing.done', 'Done')}
                </button>
            </div>
        </div>
    );
};

export default ViewingSuccess;
