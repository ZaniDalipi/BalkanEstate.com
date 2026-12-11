import type { Property, VisitAvailability } from '@/src/shared/types';

/** What the server says about a listing's viewing hours (or what the listing itself says). */
export interface AvailabilityData {
    enabled: boolean;
    days: number[];
    timeSlots: string[];
    slotDurationMinutes: number;
    notes: string;
    bookedSlots: string[];
}

export type Step = 'datetime' | 'details' | 'confirm';
export const STEPS: Step[] = ['datetime', 'details', 'confirm'];

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** Convert "14:30" → "2:30 PM" */
export function formatTime12h(time: string): string {
    const [h, m] = time.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** Generate time slots from start/end time and duration (mirrors backend logic) */
export function generateTimeSlotsFromConfig(startTime: string, endTime: string, durationMinutes: number): string[] {
    const slots: string[] = [];
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return slots;
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    for (let m = startMinutes; m + durationMinutes <= endMinutes; m += durationMinutes) {
        const h = Math.floor(m / 60);
        const min = m % 60;
        slots.push(`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
    }
    return slots;
}

/**
 * The listing's own visit hours, used when the server cannot be asked (no
 * booked slots known then); weekdays 9 to 6 in half hours when it has none.
 */
export function localAvailability(va: VisitAvailability | undefined): AvailabilityData {
    if (va?.enabled) {
        return {
            enabled: true,
            days: va.days ?? [1, 2, 3, 4, 5],
            timeSlots: generateTimeSlotsFromConfig(va.startTime ?? '09:00', va.endTime ?? '18:00', va.slotDurationMinutes ?? 30),
            slotDurationMinutes: va.slotDurationMinutes ?? 30,
            notes: va.notes ?? '',
            bookedSlots: [],
        };
    }
    return {
        enabled: false,
        days: [1, 2, 3, 4, 5],
        timeSlots: generateTimeSlotsFromConfig('09:00', '18:00', 30),
        slotDurationMinutes: 30,
        notes: '',
        bookedSlots: [],
    };
}

export interface ViewingDate { value: string; label: string; dayName: string; dayOfWeek: number }

/** Up to 10 bookable days in the next three weeks (from tomorrow), on the allowed weekdays. */
export function upcomingViewingDates(today: Date, allowedDays: number[]): ViewingDate[] {
    const dates: ViewingDate[] = [];
    for (let i = 1; i <= 21; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        if (allowedDays.includes(d.getDay())) {
            // Local year/month/day, so a UTC offset cannot shift the date.
            const localDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            dates.push({
                value: localDateStr,
                label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
                dayOfWeek: d.getDay(),
            });
        }
        if (dates.length >= 10) break;
    }
    return dates;
}

const DEFAULT_SLOTS = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00',
];

/** The day's slots, each marked booked when it is taken on the picked date. */
export function slotsForDate(availability: AvailabilityData | null, selectedDate: string): { time: string; booked: boolean }[] {
    const allSlots = availability?.timeSlots || DEFAULT_SLOTS;
    const bookedSet = new Set(availability?.bookedSlots || []);
    return allSlots.map(slot => ({ time: slot, booked: selectedDate ? bookedSet.has(`${selectedDate}_${slot}`) : false }));
}

/** How a booked slot is keyed in `bookedSlots`. */
export const bookedSlotKey = (date: string, time: string) => `${date}_${time}`;

/** The listing as the modal names it. */
export const listingTitle = (property: Property) => property.title || `${property.propertyType} in ${property.city}`;
export const listingLocation = (property: Property) => [property.address, property.city, property.country].filter(Boolean).join(', ');

export function generateICSFile(property: Property, date: string, timeSlot: string, durationMinutes: number, summaryLabel: string, descriptionLabel: string): string {
    const [hours, minutes] = timeSlot.split(':').map(Number);
    const startDate = new Date(date);
    startDate.setHours(hours, minutes, 0, 0);
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000);

    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const location = [property.address, property.city, property.country].filter(Boolean).join(', ');
    const title = property.title || `${property.propertyType} in ${property.city}`;

    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//BalkanEstate//Viewing//EN',
        'BEGIN:VEVENT',
        `DTSTART:${fmt(startDate)}`,
        `DTEND:${fmt(endDate)}`,
        `SUMMARY:${summaryLabel} - ${title}`,
        `DESCRIPTION:${descriptionLabel} ${title} at ${location}`,
        `LOCATION:${location}`,
        'STATUS:CONFIRMED',
        `UID:${Date.now()}@balkanestateai.com`,
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');
}
