import React from 'react';
import { STEPS } from '../../../domain/viewingSchedule';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** The blue header: title, the listing, close, and the three-step indicator. */
const ViewingHeader: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, property, requestClose, isSubmitted, step } = v;
    return (
        <div className="px-5 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
            <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-bold">{t('rental:viewing.title', 'Schedule a Viewing')}</h2>
                    <p className="text-xs text-blue-100 mt-0.5 truncate">{property.title || `${property.propertyType} in ${property.city}`}</p>
                </div>
                <button
                    onClick={requestClose}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all flex-shrink-0 ml-3"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Step indicator */}
            {!isSubmitted && (
                <div className="flex items-center gap-2 mt-3">
                    {STEPS.map((s, i) => (
                        <React.Fragment key={s}>
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                step === s ? 'bg-white text-blue-600 shadow-lg' :
                                STEPS.indexOf(step) > i ? 'bg-white/80 text-blue-600' :
                                'bg-blue-500/40 text-blue-200'
                            }`}>
                                {STEPS.indexOf(step) > i ? (
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                ) : i + 1}
                            </div>
                            {i < 2 && <div className={`flex-1 h-0.5 rounded transition-all ${STEPS.indexOf(step) > i ? 'bg-white/80' : 'bg-blue-500/30'}`} />}
                        </React.Fragment>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ViewingHeader;
