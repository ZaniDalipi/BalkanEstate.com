import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatTime12h } from '../../../domain/viewingSchedule';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** Step 1: the viewing hours, the owner's notes, a date and a time. */
const ViewingDateTimeStep: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, availability, availableDates, selectedDate, setSelectedDate, setSelectedTime, timeSlots, selectedTime, setError } = v;
    return (
        <div className="space-y-5">
            {/* Availability schedule summary */}
            {availability?.enabled && (
                <div className="flex items-start gap-2.5 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <SoftIcon name="clock" className="w-5 h-5 flex-shrink-0" />
                    <div className="text-xs text-blue-800">
                        <span className="font-medium">{t('rental:viewing.availableHours', 'Available hours')}:</span>{' '}
                        {formatTime12h(availability.timeSlots[0])} – {formatTime12h(availability.timeSlots[availability.timeSlots.length - 1])}
                        {availability.slotDurationMinutes && (
                            <span className="text-blue-600"> ({availability.slotDurationMinutes} {t('rental:viewing.minSlots', 'min slots')})</span>
                        )}
                    </div>
                </div>
            )}

            {/* Seller notes */}
            {availability?.notes && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <SoftIcon name="info" className="w-5 h-5 flex-shrink-0" />
                    <p className="text-xs text-amber-800">{availability.notes}</p>
                </div>
            )}

            {/* Date Selection */}
            <div>
                <label className="block text-sm font-semibold text-neutral-700 mb-2">
                    {t('rental:viewing.selectDate', 'Select a date')}
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {availableDates.map(d => (
                        <button
                            key={d.value}
                            onClick={() => { setSelectedDate(d.value); setSelectedTime(''); }}
                            className={`px-2 py-2.5 rounded-lg text-center transition-all border ${
                                selectedDate === d.value
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-300'
                                    : 'bg-white text-neutral-700 border-neutral-200 hover:border-blue-300 hover:bg-blue-50'
                            }`}
                        >
                            <div className="text-[10px] font-medium opacity-70">{d.dayName}</div>
                            <div className="text-xs font-bold">{d.label}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Time Selection */}
            {selectedDate && (
                <div>
                    <label className="block text-sm font-semibold text-neutral-700 mb-2">
                        {t('rental:viewing.selectTime', 'Select a time')}
                    </label>
                    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x snap-mandatory">
                        {timeSlots.map(({ time, booked }) => (
                            <button
                                key={time}
                                onClick={() => !booked && setSelectedTime(time)}
                                disabled={booked}
                                className={`flex-shrink-0 snap-start px-3.5 py-2 rounded-full text-sm font-medium transition-all border whitespace-nowrap ${
                                    booked
                                        ? 'bg-neutral-100 text-neutral-300 border-neutral-100 cursor-not-allowed line-through'
                                        : selectedTime === time
                                            ? 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-200'
                                            : 'bg-white text-neutral-700 border-neutral-200 hover:border-blue-400 hover:bg-blue-50 active:bg-blue-100'
                                }`}
                                title={booked ? t('rental:viewing.slotBooked', 'Already booked') : formatTime12h(time)}
                            >
                                {formatTime12h(time)}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ViewingDateTimeStep;
