import React from 'react';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** Back, and Continue / Review / Confirm for the step shown. */
const ViewingFooter: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, step, setStep, isSubmitting, canProceedToDetails, validateDetails, canProceedToConfirm, handleSubmit } = v;
    return (
        <div className="px-5 py-4 border-t border-neutral-100 flex items-center justify-between bg-neutral-50/50">
            {step !== 'datetime' ? (
                <button
                    onClick={() => setStep(step === 'confirm' ? 'details' : 'datetime')}
                    disabled={isSubmitting}
                    className="flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700 font-medium transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    {t('rental:viewing.back', 'Back')}
                </button>
            ) : <div />}

            {step === 'datetime' && (
                <button
                    onClick={() => setStep('details')}
                    disabled={!canProceedToDetails}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-sm font-semibold rounded-lg transition-all shadow-sm disabled:shadow-none"
                >
                    {t('rental:viewing.continue', 'Continue')}
                </button>
            )}
            {step === 'details' && (
                <button
                    onClick={() => {
                        if (validateDetails()) setStep('confirm');
                    }}
                    className={`px-6 py-2.5 text-sm font-semibold rounded-lg transition-all shadow-sm ${
                        canProceedToConfirm
                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                            : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                    }`}
                >
                    {t('rental:viewing.review', 'Review')}
                </button>
            )}
            {step === 'confirm' && (
                <button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-bold rounded-lg transition-all shadow-sm flex items-center gap-2"
                >
                    {isSubmitting ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            {t('rental:viewing.submitting', 'Scheduling...')}
                        </>
                    ) : (
                        t('rental:viewing.confirmRequest', 'Confirm Request')
                    )}
                </button>
            )}
        </div>
    );
};

export default ViewingFooter;
