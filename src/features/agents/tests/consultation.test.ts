import { describe, expect, it } from 'vitest';
import {
  bookableDays, changeConsultation, checkConsultation, CONSULTATION_TIMES, consultationMessage, EMPTY_CONSULTATION, failureOf, MAX_NOTES, timesOn,
} from '../domain/consultation';

const NOON = new Date(2026, 11, 28, 12, 0);
const EVENING = new Date(2026, 11, 31, 17, 0);
const good = { date: '2026-12-29', time: '10:00', topic: 'buying', notes: '' };
const wrong = (change: Partial<typeof good>, now = NOON) => checkConsultation({ ...good, ...change }, now).map(([field, check]) => [field, check.code]);

describe('the times that can be chosen', () => {
  it('leaves out what has passed today, and offers all of them on other days', () => {
    expect(timesOn('2026-12-28', NOON)).toEqual(['13:00', '14:00', '15:00', '16:00', '17:00']);
    expect(timesOn('2026-12-29', NOON)).toEqual([...CONSULTATION_TIMES]);
    expect(timesOn('', NOON)).toEqual([...CONSULTATION_TIMES]);
  });

  it('offers 90 days, from tomorrow once the last time of today has passed', () => {
    expect(bookableDays(NOON)).toEqual({ min: '2026-12-28', max: '2027-03-28' });
    expect(bookableDays(EVENING)).toEqual({ min: '2027-01-01', max: '2027-03-31' });
  });

  it.each(['0002-01-01', '0020-12-29', '2026-12-27', '2028-01-01'])('drops the date %s, also from a saved draft', (date) => {
    expect(changeConsultation(EMPTY_CONSULTATION, { ...good, date }, NOON)).toEqual({ ...good, date: '' });
  });

  it('drops a chosen time that the new date no longer offers', () => {
    expect(changeConsultation(good, { date: '2026-12-28' }, NOON).time).toBe('');
    expect(changeConsultation({ ...good, time: '15:00' }, { date: '2026-12-28' }, NOON).time).toBe('15:00');
  });
});

describe('checkConsultation', () => {
  it('accepts a complete request', () => {
    expect(wrong({})).toEqual([]);
  });

  it('names every field that is missing, in the order of the form', () => {
    expect(checkConsultation(EMPTY_CONSULTATION, NOON).map(([field, check]) => [field, check.code])).toEqual([['date', 'required'], ['time', 'required'], ['topic', 'required']]);
  });

  it('refuses a day or a time that has passed, and notes that are too long', () => {
    expect(wrong({ date: '2026-12-27', time: '' })).toEqual([['date', 'dateTooEarly'], ['time', 'required']]);
    expect(wrong({ date: '2028-01-01' })).toEqual([['date', 'dateTooLate']]);
    expect(wrong({ date: '0020-12-29', time: '' })).toEqual([['date', 'dateNotReal'], ['time', 'required']]);
    expect(wrong({ date: '2026-12-28', time: '12:00' })).toEqual([['time', 'timePassed']]);
    expect(wrong({ notes: 'x'.repeat(MAX_NOTES + 1) })).toEqual([['notes', 'maxLength']]);
  });
});

it('writes the request for the inbox', () => {
  expect(consultationMessage({ ...good, notes: '  A flat in Tirana ' })).toBe('Consultation Request:\n\nPreferred Date: 29/12/2026\nPreferred Time: 10:00\nTopic: buying\nNotes: A flat in Tirana');
  expect(consultationMessage(good)).toContain('Notes: No additional notes');
});

it('tells the refusals apart', () => {
  expect([404, 429, 500, undefined].map(failureOf)).toEqual(['agentUnavailable', 'tooMany', 'sendFailed', 'sendFailed']);
});
