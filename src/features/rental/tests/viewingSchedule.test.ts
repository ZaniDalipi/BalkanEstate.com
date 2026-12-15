import { describe, it, expect } from 'vitest';
import type { Property } from '@/src/shared/types';
import {
  bookedSlotKey, formatTime12h, generateICSFile, generateTimeSlotsFromConfig, isValidEmail, listingLocation, listingTitle,
  localAvailability, slotsForDate, upcomingViewingDates,
} from '../domain/viewingSchedule';

describe('viewing schedule rules', () => {
  it('reads times on a 12-hour clock', () => {
    expect(formatTime12h('00:05')).toBe('12:05 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('14:30')).toBe('2:30 PM');
  });

  it('cuts the visit hours into slots that fit, and none for a broken config', () => {
    expect(generateTimeSlotsFromConfig('09:00', '10:30', 30)).toEqual(['09:00', '09:30', '10:00']);
    expect(generateTimeSlotsFromConfig('09:00', '10:20', 30)).toEqual(['09:00', '09:30']);
    expect(generateTimeSlotsFromConfig('x', '10:00', 30)).toEqual([]);
  });

  it("uses the listing's own hours, or weekdays 9 to 6 switched off", () => {
    expect(localAvailability({ enabled: true, days: [6], startTime: '10:00', endTime: '11:00', slotDurationMinutes: 60, notes: 'Ring' } as never))
      .toEqual({ enabled: true, days: [6], timeSlots: ['10:00'], slotDurationMinutes: 60, notes: 'Ring', bookedSlots: [] });
    const none = localAvailability(undefined);
    expect(none.enabled).toBe(false);
    expect(none.days).toEqual([1, 2, 3, 4, 5]);
    expect(none.timeSlots[0]).toBe('09:00');
    expect(none.timeSlots).toHaveLength(18);
  });

  it('offers up to 10 days from tomorrow on the allowed weekdays', () => {
    const monday = new Date(2026, 11, 7, 12); // Mon 7 Dec 2026
    const dates = upcomingViewingDates(monday, [1, 3]);
    expect(dates[0]).toMatchObject({ value: '2026-12-09', dayOfWeek: 3 });
    expect(dates.every(d => d.dayOfWeek === 1 || d.dayOfWeek === 3)).toBe(true);
    expect(upcomingViewingDates(monday, [0, 1, 2, 3, 4, 5, 6])).toHaveLength(10);
  });

  it('marks a slot booked only on the picked date', () => {
    const availability = localAvailability({ enabled: true, startTime: '10:00', endTime: '11:00', slotDurationMinutes: 30 } as never);
    availability.bookedSlots = [bookedSlotKey('2026-12-09', '10:00')];
    expect(slotsForDate(availability, '2026-12-09')).toEqual([{ time: '10:00', booked: true }, { time: '10:30', booked: false }]);
    expect(slotsForDate(availability, '')[0].booked).toBe(false);
    expect(slotsForDate(null, '')).toHaveLength(18);
  });

  it('checks emails and names the listing', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('a@b')).toBe(false);
    const property = { title: '', propertyType: 'apartment', city: 'Tirana', address: 'Rruga 1', country: 'Albania' } as unknown as Property;
    expect(listingTitle(property)).toBe('apartment in Tirana');
    expect(listingLocation(property)).toBe('Rruga 1, Tirana, Albania');
  });

  it('writes a calendar file for the slot', () => {
    const property = { title: 'Flat', city: 'Tirana', country: 'Albania' } as unknown as Property;
    const ics = generateICSFile(property, '2026-12-09', '10:00', 30, 'Viewing', 'Viewing of');
    expect(ics.split('\r\n')).toEqual(expect.arrayContaining([
      'BEGIN:VCALENDAR', 'SUMMARY:Viewing - Flat', 'DESCRIPTION:Viewing of Flat at Tirana, Albania', 'LOCATION:Tirana, Albania', 'END:VCALENDAR',
    ]));
  });
});
