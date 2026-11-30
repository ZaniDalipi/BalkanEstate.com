/**
 * What a residence tells buyers beyond its homes: how it is built
 * (specifications), where construction stands (milestones), how it is paid
 * for (payment plan) and what is nearby (distances).
 *
 * Each normaliser checks one editable field the way updateDevelopment expects:
 * it returns the clean value to store (undefined clears it) or throws a
 * ValidationError with a code the client translates and the exact field path
 * ("paymentPlan.steps.2.percent"), so the dashboard can put the reason next
 * to the right input. The client repeats these checks
 * (validation/residenceProfileValidation.ts) but the server is the authority.
 */
import { ValidationError } from './developmentService';

import { NEARBY_KINDS, SPEC_CATEGORIES, TRAVEL_MODES, type NearbyKind, type SpecCategory, type TravelMode } from '../../config/developments';

export { NEARBY_KINDS, SPEC_CATEGORIES, TRAVEL_MODES };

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

export interface ResidenceSpec {
  category: SpecCategory;
  text: string;
}

export interface ResidenceMilestone {
  title: string;
  /** First day of the month it happened or is planned (shown as "March 2026"). */
  date: Date;
  done: boolean;
  note?: string;
  /** One of the residence's own photos (cover or gallery). */
  photoUrl?: string;
}

export interface PaymentPlan {
  steps: { label: string; percent: number }[];
  note?: string;
}

export interface NearbyPlace {
  kind: NearbyKind;
  name?: string;
  minutes: number;
  mode: TravelMode;
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

const invalid = (field: string, message: string) => new ValidationError(message, { code: 'FIELD_INVALID', field });
const required = (field: string) => new ValidationError(`${field} is required`, { code: 'FIELD_REQUIRED', field });
const tooLong = (field: string, max: number) => new ValidationError(`${field} is longer than ${max}`, { code: 'FIELD_TOO_LONG', field, params: { max } });

/** A list field: absent/null clears it; anything but an array is refused; too many entries is refused. */
const listOf = (value: unknown, field: string, max: number): unknown[] | undefined => {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) throw invalid(field, `${field} must be a list`);
  if (value.length > max) throw new ValidationError(`At most ${max} ${field}`, { code: 'TOO_MANY_ITEMS', field, params: { max } });
  return value;
};

/** Required text up to `max` characters. */
const textField = (raw: unknown, field: string, max: number): string => {
  const v = str(raw);
  if (!v) throw required(field);
  if (v.length > max) throw tooLong(field, max);
  return v;
};

/** Optional text up to `max` characters; '' is left out. */
const optionalText = (raw: unknown, field: string, max: number): string | undefined => {
  const v = str(raw);
  if (v.length > max) throw tooLong(field, max);
  return v || undefined;
};

const oneOf = <T extends string>(raw: unknown, field: string, options: readonly T[]): T => {
  if (typeof raw !== 'string' || !(options as readonly string[]).includes(raw)) throw invalid(field, `${field} must be one of: ${options.join(', ')}`);
  return raw as T;
};

const wholeNumber = (raw: unknown, field: string, min: number, max: number): number => {
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) {
    throw new ValidationError(`${field} must be a whole number from ${min} to ${max}`, { code: 'FIELD_RANGE', field, params: { min, max } });
  }
  return n;
};

/** Building specifications: category + what it is ("Triple-glazed PVC, Rehau"). */
export function normalizeSpecifications(value: unknown): ResidenceSpec[] | undefined {
  const list = listOf(value, 'specifications', PROFILE_LIMITS.specs);
  if (!list) return undefined;
  const out = list.map((raw, i) => {
    const at = `specifications.${i}`;
    if (!isObj(raw)) throw invalid(at, `${at} must be an object`);
    return {
      category: oneOf(raw.category, `${at}.category`, SPEC_CATEGORIES),
      text: textField(raw.text, `${at}.text`, PROFILE_LIMITS.specText),
    };
  });
  return out.length ? out : undefined;
}

/** "2026-03" (or a full ISO date) → the first day of that month, UTC. */
const monthDate = (raw: unknown, field: string): Date => {
  const m = typeof raw === 'string' ? /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(raw.trim()) : null;
  const year = m ? Number(m[1]) : NaN;
  const month = m ? Number(m[2]) : NaN;
  if (!m || month < 1 || month > 12 || year < 1900 || year > 2200) throw invalid(field, `${field} must be a month like 2026-03`);
  return new Date(Date.UTC(year, month - 1, 1));
};

/**
 * Construction milestones in date order. A photo must be one of the
 * residence's own (so no outside image is ever shown on its page).
 */
export function normalizeMilestones(value: unknown, residencePhotos: string[]): ResidenceMilestone[] | undefined {
  const list = listOf(value, 'milestones', PROFILE_LIMITS.milestones);
  if (!list) return undefined;
  const photos = new Set(residencePhotos);
  const out = list.map((raw, i) => {
    const at = `milestones.${i}`;
    if (!isObj(raw)) throw invalid(at, `${at} must be an object`);
    if (raw.done !== undefined && typeof raw.done !== 'boolean') throw invalid(`${at}.done`, `${at}.done must be true or false`);
    const photoUrl = str(raw.photoUrl) || undefined;
    if (photoUrl && !photos.has(photoUrl)) throw invalid(`${at}.photoUrl`, `${at}.photoUrl must be one of the residence's photos`);
    const note = optionalText(raw.note, `${at}.note`, PROFILE_LIMITS.milestoneNote);
    return {
      title: textField(raw.title, `${at}.title`, PROFILE_LIMITS.milestoneTitle),
      date: monthDate(raw.date, `${at}.date`),
      done: raw.done === true,
      ...(note ? { note } : {}),
      ...(photoUrl ? { photoUrl } : {}),
    };
  });
  out.sort((a, b) => a.date.getTime() - b.date.getTime());
  return out.length ? out : undefined;
}

/** Instalments in order; whole percents that add up to exactly 100. No steps clears the plan. */
export function normalizePaymentPlan(value: unknown): PaymentPlan | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isObj(value)) throw invalid('paymentPlan', 'paymentPlan must be an object');
  const steps = listOf(value.steps, 'paymentPlan.steps', PROFILE_LIMITS.paymentSteps) ?? [];
  const note = optionalText(value.note, 'paymentPlan.note', PROFILE_LIMITS.paymentNote);
  if (steps.length === 0) return undefined;
  const clean = steps.map((raw, i) => {
    const at = `paymentPlan.steps.${i}`;
    if (!isObj(raw)) throw invalid(at, `${at} must be an object`);
    return { label: textField(raw.label, `${at}.label`, PROFILE_LIMITS.paymentLabel), percent: wholeNumber(raw.percent, `${at}.percent`, 1, 100) };
  });
  const total = clean.reduce((n, s) => n + s.percent, 0);
  if (total !== 100) {
    throw new ValidationError(`Payment plan steps add up to ${total}%, not 100%`, { code: 'PAYMENT_PLAN_TOTAL', field: 'paymentPlan.steps', params: { total } });
  }
  return { steps: clean, ...(note ? { note } : {}) };
}

/** Places nearby with the travel time, shortest first. */
export function normalizeNearby(value: unknown): NearbyPlace[] | undefined {
  const list = listOf(value, 'nearby', PROFILE_LIMITS.nearby);
  if (!list) return undefined;
  const out = list.map((raw, i) => {
    const at = `nearby.${i}`;
    if (!isObj(raw)) throw invalid(at, `${at} must be an object`);
    const name = optionalText(raw.name, `${at}.name`, PROFILE_LIMITS.nearbyName);
    const kind = oneOf(raw.kind, `${at}.kind`, NEARBY_KINDS);
    // "Other" means nothing without a name.
    if (kind === 'other' && !name) throw required(`${at}.name`);
    return {
      kind,
      ...(name ? { name } : {}),
      minutes: wholeNumber(raw.minutes, `${at}.minutes`, 1, PROFILE_LIMITS.minutes),
      mode: oneOf(raw.mode ?? 'walk', `${at}.mode`, TRAVEL_MODES),
    };
  });
  out.sort((a, b) => a.minutes - b.minutes);
  return out.length ? out : undefined;
}
