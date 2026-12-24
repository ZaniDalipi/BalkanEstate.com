import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import {
    generateICSFile, listingLocation, slotsForDate, upcomingViewingDates,
} from '../../../domain/viewingSchedule';
import { useViewingAvailability } from './useViewingAvailability';
import { useViewingDismiss } from './useViewingDismiss';
import { useViewingForm } from './useViewingForm';

/** Everything the schedule-a-viewing modal shows and does. */
export function useScheduleViewing(property: Property, isOpen: boolean, onClose: () => void) {
    const { t } = useTranslation(['rental', 'common']);
    const avail = useViewingAvailability(property, isOpen);
    const form = useViewingForm({ property, isOpen, t, availability: avail.availability, setAvailability: avail.setAvailability });
    const dismiss = useViewingDismiss({ isOpen, isSubmitting: form.isSubmitting, hasUnsavedChanges: form.hasUnsavedChanges, onClose });

    const availableDates = useMemo(
        () => upcomingViewingDates(new Date(), avail.availability?.days || [1, 2, 3, 4, 5]),
        [avail.availability?.days],
    );
    const timeSlots = useMemo(() => slotsForDate(avail.availability, form.selectedDate), [avail.availability, form.selectedDate]);

    const handleDownloadCalendar = () => {
        const duration = avail.availability?.slotDurationMinutes || 30;
        const icsContent = generateICSFile(property, form.selectedDate, form.selectedTime, duration, t('rental:viewing.ics.summary'), t('rental:viewing.ics.description'));
        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `viewing-${property.id}-${form.selectedDate}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const formattedDate = form.selectedDate
        ? new Date(form.selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
        : '';

    return {
        t, property, onClose, ...avail, ...form, ...dismiss,
        availableDates, timeSlots, handleDownloadCalendar, formattedDate, location: listingLocation(property),
    };
}

export type ScheduleViewingState = ReturnType<typeof useScheduleViewing>;
