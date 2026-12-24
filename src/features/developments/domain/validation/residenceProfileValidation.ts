/**
 * Client checks for the residence profile editors — the same rules the server
 * applies (backend/src/modules/residences/application/residenceProfile.ts), so most
 * mistakes are caught before a round trip. Each check returns errors keyed by
 * the same field path the server uses ("paymentPlan.steps.2.percent"), with
 * an i18n key under `developments` as the value. An empty object means valid.
 */
import { NEARBY_KINDS, SPEC_CATEGORIES, TRAVEL_MODES, type NearbyKind, type SpecCategory, type TravelMode } from '../types';

export const PROFILE_LIMITS = {
  specs: 30,
  specText: 200,
  milestones: 20,
  milestoneTitle: 80,
  milestoneNote: 300,
  paymentSteps: 10,
  paymentLabel: 80,
  paymentNote: 300,
  nearby: 20,
  nearbyName: 60,
  minutes: 240,
} as const;

/** field path → i18n key */
export type ProfileErrors = Record<string, string>;

/** Rows as the editors hold them: numbers still as typed. */
export interface SpecRow { category: SpecCategory | ''; text: string }
export interface MilestoneRow { title: string; date: string; done: boolean; note: string; photoUrl: string }
export interface PaymentStepRow { label: string; percent: string }
export interface NearbyRow { kind: NearbyKind | ''; name: string; minutes: string; mode: TravelMode }

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const isWhole = (v: string, min: number, max: number) => /^\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= max;

export const validateSpecifications = (rows: SpecRow[]): ProfileErrors => {
  const e: ProfileErrors = {};
  if (rows.length > PROFILE_LIMITS.specs) e.specifications = 'profile.errors.tooMany';
  rows.forEach((r, i) => {
    if (!(SPEC_CATEGORIES as readonly string[]).includes(r.category)) e[`specifications.${i}.category`] = 'profile.errors.pick';
    const text = r.text.trim();
    if (!text) e[`specifications.${i}.text`] = 'profile.errors.required';
    else if (text.length > PROFILE_LIMITS.specText) e[`specifications.${i}.text`] = 'profile.errors.tooLong';
  });
  return e;
};

export const validateMilestones = (rows: MilestoneRow[]): ProfileErrors => {
  const e: ProfileErrors = {};
  if (rows.length > PROFILE_LIMITS.milestones) e.milestones = 'profile.errors.tooMany';
  rows.forEach((r, i) => {
    const title = r.title.trim();
    if (!title) e[`milestones.${i}.title`] = 'profile.errors.required';
    else if (title.length > PROFILE_LIMITS.milestoneTitle) e[`milestones.${i}.title`] = 'profile.errors.tooLong';
    if (!MONTH.test(r.date)) e[`milestones.${i}.date`] = 'profile.errors.month';
    if (r.note.trim().length > PROFILE_LIMITS.milestoneNote) e[`milestones.${i}.note`] = 'profile.errors.tooLong';
  });
  return e;
};

/** The steps' total so far, ignoring percents that aren't whole numbers yet. */
export const paymentTotal = (steps: PaymentStepRow[]): number =>
  steps.reduce((n, s) => n + (/^\d+$/.test(s.percent.trim()) ? Number(s.percent) : 0), 0);

export const validatePaymentPlan = (steps: PaymentStepRow[], note: string): ProfileErrors => {
  const e: ProfileErrors = {};
  if (steps.length > PROFILE_LIMITS.paymentSteps) e['paymentPlan.steps'] = 'profile.errors.tooMany';
  steps.forEach((s, i) => {
    const label = s.label.trim();
    if (!label) e[`paymentPlan.steps.${i}.label`] = 'profile.errors.required';
    else if (label.length > PROFILE_LIMITS.paymentLabel) e[`paymentPlan.steps.${i}.label`] = 'profile.errors.tooLong';
    if (!isWhole(s.percent, 1, 100)) e[`paymentPlan.steps.${i}.percent`] = 'profile.errors.percent';
  });
  const allWhole = steps.every((s) => isWhole(s.percent, 1, 100));
  if (steps.length > 0 && allWhole && paymentTotal(steps) !== 100) e['paymentPlan.steps'] = 'profile.errors.total';
  if (note.trim().length > PROFILE_LIMITS.paymentNote) e['paymentPlan.note'] = 'profile.errors.tooLong';
  return e;
};

export const validateNearby = (rows: NearbyRow[]): ProfileErrors => {
  const e: ProfileErrors = {};
  if (rows.length > PROFILE_LIMITS.nearby) e.nearby = 'profile.errors.tooMany';
  rows.forEach((r, i) => {
    if (!(NEARBY_KINDS as readonly string[]).includes(r.kind)) e[`nearby.${i}.kind`] = 'profile.errors.pick';
    const name = r.name.trim();
    if (name.length > PROFILE_LIMITS.nearbyName) e[`nearby.${i}.name`] = 'profile.errors.tooLong';
    else if (r.kind === 'other' && !name) e[`nearby.${i}.name`] = 'profile.errors.required';
    if (!isWhole(r.minutes, 1, PROFILE_LIMITS.minutes)) e[`nearby.${i}.minutes`] = 'profile.errors.minutes';
    if (!(TRAVEL_MODES as readonly string[]).includes(r.mode)) e[`nearby.${i}.mode`] = 'profile.errors.pick';
  });
  return e;
};
