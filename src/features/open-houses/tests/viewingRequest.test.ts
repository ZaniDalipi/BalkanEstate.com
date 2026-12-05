import { describe, expect, it } from 'vitest';
import {
  applyViewingAnswer, daysUntilViewing, isPastViewing, viewingNearness, viewingPropertyTitle,
  type SellerViewings, type ViewingRequest,
} from '../domain/viewingRequest';

const NOW = new Date('2026-03-10T15:30:00Z');
const day = (iso: string) => `${iso}T00:00:00.000Z`;
const request = (id: string, status: ViewingRequest['status']): ViewingRequest => ({
  id, status, property: { _id: `p-${id}` }, visitorName: 'V', visitorEmail: 'v@example.test',
  date: day('2026-03-12'), timeSlot: '10:00', createdAt: day('2026-03-01'),
});
const LIST: SellerViewings = {
  viewings: [request('a', 'pending'), request('b', 'confirmed')],
  counts: { pending: 1, confirmed: 1, cancelled: 0, completed: 0, total: 2 },
};

describe('applyViewingAnswer', () => {
  it('gives the request its new status and moves it between the counts', () => {
    const next = applyViewingAnswer(LIST, 'a', 'confirmed');
    expect(next.viewings[0].status).toBe('confirmed');
    expect(next.counts).toEqual({ pending: 0, confirmed: 2, cancelled: 0, completed: 0, total: 2 });
    expect(LIST.viewings[0].status).toBe('pending');
  });

  it('records a seller\'s decline with the trimmed reason', () => {
    const next = applyViewingAnswer(LIST, 'b', 'cancelled', '  Booked  ');
    expect(next.viewings[1]).toMatchObject({ status: 'cancelled', cancelledBy: 'seller', cancelReason: 'Booked' });
    expect(next.counts.confirmed).toBe(0);
    expect(next.counts.cancelled).toBe(1);
  });

  it('never counts below zero, and leaves an unknown request alone', () => {
    const zero = { ...LIST, counts: { ...LIST.counts, pending: 0 } };
    expect(applyViewingAnswer(zero, 'a', 'completed').counts.pending).toBe(0);
    expect(applyViewingAnswer(LIST, 'zz', 'completed')).toBe(LIST);
  });
});

describe('how near a viewing is', () => {
  it.each([
    ['2026-03-09', { kind: 'past' }],
    ['2026-03-10', { kind: 'today' }],
    ['2026-03-11', { kind: 'tomorrow' }],
    ['2026-03-17', { kind: 'inDays', count: 7 }],
    ['2026-03-18', null],
  ])('%s is %j', (date, expected) => {
    expect(viewingNearness(day(date), NOW)).toEqual(expected);
  });

  it('counts whole UTC days and knows when a day has passed', () => {
    expect(daysUntilViewing(day('2026-03-13'), NOW)).toBe(3);
    expect(isPastViewing(day('2026-03-09'), NOW)).toBe(true);
    expect(isPastViewing(day('2026-03-10'), NOW)).toBe(false);
  });
});

describe('viewingPropertyTitle', () => {
  it('uses the title, or the type and city', () => {
    expect(viewingPropertyTitle({ _id: '1', title: 'Sea flat' })).toBe('Sea flat');
    expect(viewingPropertyTitle({ _id: '1', propertyType: 'villa', city: 'Budva' })).toBe('villa in Budva');
    expect(viewingPropertyTitle(undefined)).toBe('Property in Unknown');
  });
});
