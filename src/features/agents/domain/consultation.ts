/** Asking an agent for a consultation: what can be chosen, what is wrong with it, and how the agent reads it. */

import { fromISODate } from '@/src/shared/utils/dmyDate';
import { validateDmyDate, validateTextField, validateUpcomingTime, type FieldCheck } from '@/src/shared/utils/validation';

export const CONSULTATION_TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'] as const;
export const CONSULTATION_TOPICS = ['buying', 'selling', 'investing', 'market', 'other'] as const;
export const MAX_NOTES = 1000;

export interface ConsultationForm {
  /** yyyy-mm-dd, as a date input gives it. */
  date: string;
  time: string;
  topic: string;
  notes: string;
}
export type ConsultationField = keyof ConsultationForm;

export const EMPTY_CONSULTATION: ConsultationForm = { date: '', time: '', topic: '', notes: '' };

/** The times still open on `date`: today's past ones are left out. All of them while no date is chosen. */
export const timesOn = (date: string, now: Date): string[] =>
  CONSULTATION_TIMES.filter((time) => validateUpcomingTime(date, time, now).isValid);

/** The first day somebody can ask for: today, or tomorrow once the last time of today has passed. */
export function earliestDay(now: Date): Date {
  const last = CONSULTATION_TIMES[CONSULTATION_TIMES.length - 1];
  const [hours, minutes] = last.split(':').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
  const day = today.getTime() > now.getTime() ? now.getDate() : now.getDate() + 1;
  return new Date(now.getFullYear(), now.getMonth(), day);
}

/** The form after a change; a time that the new date no longer offers has to be chosen again. */
export function changeConsultation(form: ConsultationForm, change: Partial<ConsultationForm>, now: Date): ConsultationForm {
  const next = { ...form, ...change };
  return next.time && !timesOn(next.date, now).includes(next.time) ? { ...next, time: '' } : next;
}

const checkDate = (date: string, now: Date): FieldCheck => {
  const typed = fromISODate(date);
  return typed ? validateDmyDate(typed, { min: earliestDay(now) }) : validateTextField('', { required: true, max: 10 });
};

const checkTime = ({ date, time }: ConsultationForm, now: Date): FieldCheck => {
  const chosen = validateTextField(time, { required: true, max: 5 });
  return chosen.isValid ? validateUpcomingTime(date, time, now) : chosen;
};

/** What has to be put right before it can be sent, in the order of the form. */
export function checkConsultation(form: ConsultationForm, now: Date): [ConsultationField, FieldCheck][] {
  const checks: [ConsultationField, FieldCheck][] = [
    ['date', checkDate(form.date, now)],
    ['time', checkTime(form, now)],
    ['topic', validateTextField(form.topic, { required: true, max: 20 })],
    ['notes', validateTextField(form.notes, { max: MAX_NOTES })],
  ];
  return checks.filter(([, check]) => !check.isValid);
}

/** The request as the agent reads it in the inbox. */
export const consultationMessage = ({ date, time, topic, notes }: ConsultationForm): string => [
  'Consultation Request:',
  '',
  `Preferred Date: ${fromISODate(date)}`,
  `Preferred Time: ${time}`,
  `Topic: ${topic}`,
  `Notes: ${notes.trim() || 'No additional notes'}`,
].join('\n');

export type ConsultationFailure = 'ownProfile' | 'agentUnavailable' | 'tooMany' | 'sendFailed';

/** Why the server refused it, from the answer's status. */
export function failureOf(status: number | undefined): ConsultationFailure {
  if (status === 404) return 'agentUnavailable';
  return status === 429 ? 'tooMany' : 'sendFailed';
}
