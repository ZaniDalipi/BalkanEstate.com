/** When visitors may book a viewing: on/off, days, hours, slot length and a note. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { Button } from '@/src/shared/components/ui/liquid-glass-button';
import { ClockTimeInput } from '@/src/shared/components/forms/ClockTimeInput';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'handleVisitAvailabilityChange' | 'handleVisitDayToggle'> & {
    availability: ListingFormState['listingData']['visitAvailability'];
    /** The hours are not real 24-hour times or end before they start. */
    error?: string;
};

/** Monday first; the value is the JS weekday (Sunday = 0). */
const WEEK = [
    { day: 1, key: 'mon', fallback: 'Mon' },
    { day: 2, key: 'tue', fallback: 'Tue' },
    { day: 3, key: 'wed', fallback: 'Wed' },
    { day: 4, key: 'thu', fallback: 'Thu' },
    { day: 5, key: 'fri', fallback: 'Fri' },
    { day: 6, key: 'sat', fallback: 'Sat' },
    { day: 0, key: 'sun', fallback: 'Sun' },
] as const;

const SLOT_MINUTES = [15, 30, 45, 60] as const;

const VisitAvailabilityFields: React.FC<Props> = ({ availability, handleVisitAvailabilityChange, handleVisitDayToggle, error }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <fieldset className="space-y-4 glass-fieldset border-amber-200">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <SoftIcon name="calendar" className="w-6 h-6" />
                    <h3 className="text-base font-bold text-gray-700">{t('seller:createListing.visitAvailability.title', 'Visit Availability')}</h3>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={availability.enabled}
                        onChange={(e) => handleVisitAvailabilityChange({ enabled: e.target.checked })}
                        className="rounded text-amber-500 focus:ring-amber-500/30 w-4 h-4 bg-gray-100/60 border-gray-300"
                    />
                    <span className="text-sm font-medium text-gray-500">{t('seller:createListing.visitAvailability.enable', 'Enable scheduling')}</span>
                </label>
            </div>
            <p className="text-xs text-gray-400">{t('seller:createListing.visitAvailability.description', 'Allow visitors to schedule viewings online. Define your available days and hours.')}</p>

            {availability.enabled && (
                <div className="space-y-4">
                    {/* Available Days */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-500 mb-2">{t('seller:createListing.visitAvailability.availableDays', 'Available Days')}</label>
                        <div className="flex flex-wrap gap-2">
                            {WEEK.map(({ day, key, fallback }) => {
                                const on = availability.days.includes(day);
                                return (
                                    <Button
                                        key={day}
                                        type="button"
                                        variant={on ? 'accent' : 'glass'}
                                        size="sm"
                                        onClick={() => handleVisitDayToggle(day)}
                                        className={`rounded-lg ${!on ? 'text-gray-400' : ''}`}
                                    >
                                        {t(`common:weekdays.${key}`, fallback)}
                                    </Button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Time Range */}
                    <div id={fieldAnchorId('visitAvailability')} className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="visit-startTime" className="block text-xs font-medium text-gray-400 mb-1">{t('seller:createListing.visitAvailability.startTime', 'Start Time')}</label>
                            <ClockTimeInput
                                id="visit-startTime"
                                value={availability.startTime}
                                onChange={(v) => handleVisitAvailabilityChange({ startTime: v })}
                                className="glass-input w-full px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="visit-endTime" className="block text-xs font-medium text-gray-400 mb-1">{t('seller:createListing.visitAvailability.endTime', 'End Time')}</label>
                            <ClockTimeInput
                                id="visit-endTime"
                                value={availability.endTime}
                                onChange={(v) => handleVisitAvailabilityChange({ endTime: v })}
                                error={error}
                                className="glass-input w-full px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1">{t('seller:createListing.visitAvailability.slotDuration', 'Slot Duration')}</label>
                            <select
                                value={availability.slotDurationMinutes}
                                onChange={(e) => handleVisitAvailabilityChange({ slotDurationMinutes: Number(e.target.value) })}
                                className="glass-select w-full px-3 py-2 text-sm"
                            >
                                {SLOT_MINUTES.map(min => (
                                    <option key={min} value={min}>{t(`seller:ui.geminiDescriptionGenerator.n${min}Min`, `${min} min`)}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">{t('seller:createListing.visitAvailability.notes', 'Notes for visitors')}</label>
                        <input
                            type="text"
                            value={availability.notes || ''}
                            onChange={(e) => handleVisitAvailabilityChange({ notes: e.target.value })}
                            className="glass-input w-full px-3 py-2 text-sm"
                            placeholder={t('seller:createListing.visitAvailability.notesPlaceholder', 'e.g., Ring bell at gate, parking available...')}
                        />
                    </div>
                </div>
            )}
        </fieldset>
    );
};

export default VisitAvailabilityFields;
