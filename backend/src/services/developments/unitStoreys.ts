import { ValidationError } from './developmentService';

/** How many storeys one home may have: a flat is 1, a villa often 2 or 3. */
export const UNIT_STOREYS_MIN = 1;
export const UNIT_STOREYS_MAX = 10;

/** True when `v` is a whole number of storeys the server accepts. */
export const isUnitStoreys = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= UNIT_STOREYS_MIN && v <= UNIT_STOREYS_MAX;

/** The storeys to save, or a FIELD_RANGE refusal. `undefined` leaves it unset. */
export const checkUnitStoreys = (v: unknown): number | undefined => {
  if (v === undefined || v === null) return undefined;
  if (isUnitStoreys(v)) return v;
  throw new ValidationError(
    `storeys must be a whole number from ${UNIT_STOREYS_MIN} to ${UNIT_STOREYS_MAX}`,
    { code: 'FIELD_RANGE', field: 'storeys', params: { min: UNIT_STOREYS_MIN, max: UNIT_STOREYS_MAX } }
  );
};
