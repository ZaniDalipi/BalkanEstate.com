import { fromISODate, toISODate } from '@/src/shared/utils/dmyDate';
import { validateDmyDate, validateTextField, validateWebAddressField, type FieldCheck } from '@/src/shared/utils/validation';
import type { Achievement, AchievementInput, AchievementType } from '../types';

export interface AchievementForm {
  type: AchievementType;
  title: string;
  issuingOrganization: string;
  description: string;
  /** dd/mm/yyyy, both */
  dateReceived: string;
  expiryDate: string;
  documentUrl: string;
}
export type AchievementField = Exclude<keyof AchievementForm, 'type'>;

const dayOf = (value?: string): string => fromISODate((value ?? '').slice(0, 10));
export const formOf = (achievement?: Achievement): AchievementForm => ({
  type: achievement?.type ?? 'award',
  title: achievement?.title ?? '',
  issuingOrganization: achievement?.issuingOrganization ?? '',
  description: achievement?.description ?? '',
  dateReceived: dayOf(achievement?.dateReceived),
  expiryDate: dayOf(achievement?.expiryDate),
  documentUrl: achievement?.documentUrl ?? '',
});

const dayAfter = (dmy: string): Date | undefined => {
  const iso = toISODate(dmy);
  if (!iso) return undefined;
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day + 1);
};
/** The first day it can expire: after it was received. */
export const earliestExpiry = (form: AchievementForm): Date | undefined => dayAfter(form.dateReceived);

/** The fields that are not right yet, in the order of the form. The server checks the same again. */
export function checkAchievementForm(form: AchievementForm, today = new Date()): [AchievementField, FieldCheck][] {
  const checks: [AchievementField, FieldCheck][] = [
    ['title', validateTextField(form.title, { required: true, min: 3, max: 120 })],
    ['issuingOrganization', validateTextField(form.issuingOrganization, { required: true, min: 2, max: 160 })],
    ['dateReceived', form.dateReceived ? validateDmyDate(form.dateReceived, { min: new Date(1900, 0, 1), max: today }) : validateTextField('', { required: true, max: 10 })],
    ['expiryDate', validateDmyDate(form.expiryDate, { min: earliestExpiry(form) })],
    ['description', validateTextField(form.description, { max: 1000 })],
    ['documentUrl', validateWebAddressField(form.documentUrl)],
  ];
  return checks.filter(([, check]) => !check.isValid);
}

export const inputOf = (form: AchievementForm, documentChanged: boolean): AchievementInput => ({
  type: form.type,
  title: form.title.trim(),
  issuingOrganization: form.issuingOrganization.trim(),
  description: form.description.trim(),
  dateReceived: toISODate(form.dateReceived),
  expiryDate: toISODate(form.expiryDate),
  ...(documentChanged ? { documentUrl: form.documentUrl.trim() } : {}),
});
