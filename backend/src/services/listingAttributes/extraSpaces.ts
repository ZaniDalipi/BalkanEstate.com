/**
 * Balconies, terraces and basements in imported listings.
 *
 * Source sites state these three ways, and all three are read:
 *
 *   - a labelled detail ("Balkon: Da", "Terasa: 12 m²", "Podrum: 2",
 *     "Balkon/Lođa/Terasa: Balkon, Terasa") — `applySpaceAttribute`, called
 *     by the shared attribute writer for page labels and feed keys alike;
 *   - a feed field the source's field map points at — `readExtraSpaces`;
 *   - the description, as a last resort ("2 balkona", "terasa od 20 m2") —
 *     also `readExtraSpaces`, which only accepts an explicit number, because
 *     a bare mention ("pogled s terase susjeda") is not a fact about the flat.
 *
 * Pure: no I/O, so every rule here is unit-tested on its own.
 */

export type SpaceKind = 'balcony' | 'terrace' | 'basement';

/** The Property fields each kind is stored in, as the API names them. */
export const SPACE_FIELDS: Record<SpaceKind, { count: SpaceCountField; area: SpaceAreaField }> = {
  balcony: { count: 'balconies', area: 'balconyArea' },
  terrace: { count: 'terraces', area: 'terraceArea' },
  basement: { count: 'basementRooms', area: 'basementArea' },
};

export type SpaceCountField = 'balconies' | 'terraces' | 'basementRooms';
export type SpaceAreaField = 'balconyArea' | 'terraceArea' | 'basementArea' | 'parkingArea';
export type ExtraSpaceField = SpaceCountField | SpaceAreaField;

/** Most of one kind a listing can plausibly have; more is a misread number. */
const MAX_COUNT = 20;
/** Smallest and largest believable area of one kind, in m². */
const MIN_AREA = 0.5;
const MAX_AREA = 2_000;

/**
 * Word stems for each kind, in the languages the sources publish in:
 * Serbo-Croatian (Latin and Cyrillic), Albanian, Macedonian, Bulgarian,
 * Greek, Romanian, English, German, French and Italian.
 */
const KIND_STEMS: Record<SpaceKind, string> = {
  balcony: 'balkon|ballkon|balcon|lođ|lodj|loggi|балкон|лоџ|μπαλκ',
  terrace: 'teras|terras|terrac|terraz|tarrac|veranda|терас|βεραντ|βεράντ|ταρατσ|ταράτσ',
  basement: 'podrum|bodrum|подрум|мазе|subsol|pivni[țţt]|basement|cellar|keller|υπογει|υπόγει',
};

const KIND_ORDER: readonly SpaceKind[] = ['balcony', 'terrace', 'basement'];

/** A whole word that begins with one of the kind's stems. */
const kindWord = (kind: SpaceKind) => `(?<![\\p{L}\\d])(?:${KIND_STEMS[kind]})\\p{L}*`;

const AREA_UNIT = '(?:m²|m2|м²|м2|kvm|sqm|sq\\.?\\s*m|кв\\.?\\s*м|τ\\.?μ\\.?)';
const NUMBER = '(\\d{1,4}(?:[.,]\\d{1,2})?)';

/** "No" in the source languages; a value that says the space is absent. */
const NEGATIVE_RE = /^(?:ne|no|nema|nije|bez|jo|nuk|nu|nein|non|όχι|οχι|не|нема|няма|false|0|-|—)(?![\p{L}\d.,])/iu;
/** "Yes" / "has one", a value that says the space is there without a number. */
const AFFIRMATIVE_RE = /^(?:da|yes|ima|po|ka|true|ja|oui|si|sì|ναι|да|има|✓|✔|x)(?![\p{L}\d])/iu;

const toNumber = (text: string): number => Number(text.replace(',', '.'));

const inRange = (n: number, min: number, max: number): number | undefined =>
  Number.isFinite(n) && n >= min && n <= max ? n : undefined;

const toCount = (n: number): number | undefined => inRange(n, 1, MAX_COUNT) && Number.isInteger(n) ? n : undefined;
const toArea = (n: number): number | undefined => {
  const area = inRange(n, MIN_AREA, MAX_AREA);
  return area == null ? undefined : Math.round(area * 100) / 100;
};

/** What a value says about a space: absent, or present with what is known. */
export type SpaceReading =
  | { present: false }
  | { present: true; count?: number; area?: number };

/**
 * Read the value of a detail that names one kind of space.
 *
 *   "Da" / "Yes" / "Balkon" → present          "Ne" / "Nema" / "0" → absent
 *   "2"                     → 2 of them        "6 m²" / "6,5m2"   → 6 m² (at least one)
 *   "2 x 6 m2"              → 2, 12 m² total   "2 (12 m²)"        → 2, 12 m²
 *
 * A unitless number above 10 is left unread: it is not a count, and calling
 * it an area would be a guess.
 */
export const parseSpaceValue = (raw: string, kind?: SpaceKind): SpaceReading | undefined => {
  const value = raw.trim().toLowerCase();
  if (!value) return undefined;
  if (NEGATIVE_RE.test(value)) return { present: false };

  const perUnit = value.match(new RegExp(`^(\\d{1,2})\\s*[x×*]\\s*${NUMBER}\\s*${AREA_UNIT}`, 'iu'));
  if (perUnit) {
    const count = toCount(Number(perUnit[1]));
    const each = toNumber(perUnit[2]);
    const area = count ? toArea(count * each) : undefined;
    if (count) return { present: true, count, ...(area != null && { area }) };
  }

  const areaMatch = value.match(new RegExp(`${NUMBER}\\s*${AREA_UNIT}`, 'iu'));
  const area = areaMatch ? toArea(toNumber(areaMatch[1])) : undefined;
  // A count is a number that is not the area: "2 (12 m²)", or a plain "2".
  const rest = areaMatch ? value.replace(areaMatch[0], ' ') : value;
  const countMatch = rest.match(/(?<![\d.,])(\d{1,2})(?![\d.,])/);
  const count = countMatch ? toCount(Number(countMatch[1])) : undefined;

  if (area != null || count != null) {
    if (!areaMatch && count != null && count > 10) return undefined;
    return { present: true, ...(count != null && { count }), ...(area != null && { area }) };
  }

  if (AFFIRMATIVE_RE.test(value)) return { present: true };
  if (kind && new RegExp(kindWord(kind), 'iu').test(value)) return { present: true };
  return undefined;
};

/** The kinds a combined "Balkon/Lođa/Terasa: Balkon, Terasa" value names. */
export const kindsNamedIn = (raw: string): SpaceKind[] =>
  KIND_ORDER.filter((kind) => new RegExp(kindWord(kind), 'iu').test(raw));

type Target = Record<string, unknown>;

const isEmpty = (value: unknown) => value == null || value === '';

/** Store a reading for one kind, filling only what is not known yet. */
const storeReading = (target: Target, kind: SpaceKind, reading: SpaceReading): void => {
  const { count, area } = SPACE_FIELDS[kind];
  if (!reading.present) {
    // An explicit "no" is worth keeping over silence, but never over a number.
    if (isEmpty(target[count])) target[count] = 0;
    return;
  }
  if (isEmpty(target[count]) || target[count] === 0) target[count] = reading.count ?? 1;
  if (reading.area != null && isEmpty(target[area])) target[area] = reading.area;
};

/** The label fields this module handles. */
export type SpaceLabelField = SpaceKind | SpaceAreaField | 'outdoorSpaces';

export const SPACE_LABEL_FIELDS: ReadonlySet<string> = new Set<SpaceLabelField>([
  'balcony', 'terrace', 'basement',
  'balconyArea', 'terraceArea', 'basementArea', 'parkingArea',
  'outdoorSpaces',
]);

/**
 * Write a labelled detail's value. `field` is what the label dictionary
 * resolved the label to: a kind ("Balkon"), one kind's area ("Površina
 * terase"), the parking area ("Površina garaže") or a combined outdoor-space
 * list ("Balkon/Lođa/Terasa"). The first source to state a value wins.
 */
export const applySpaceAttribute = (target: Target, field: SpaceLabelField, raw: string): void => {
  if (field === 'outdoorSpaces') {
    const reading = parseSpaceValue(raw);
    if (reading && !reading.present) return;
    for (const kind of kindsNamedIn(raw)) storeReading(target, kind, { present: true });
    return;
  }

  if (field === 'balcony' || field === 'terrace' || field === 'basement') {
    const reading = parseSpaceValue(raw, field);
    if (reading) storeReading(target, field, reading);
    return;
  }

  // An area label: the value is the area, with or without its unit.
  if (!isEmpty(target[field])) return;
  const match = raw.match(/\d{1,4}(?:[.,]\d{1,2})?/);
  const area = match ? toArea(toNumber(match[0])) : undefined;
  if (area != null) target[field] = area;
};

/** "2 balkona", "3 terraces", "2 podrumske prostorije". */
const countInText = (kind: SpaceKind) =>
  // The number must stand alone: the "2" of "54 m2 terasa" is part of a unit.
  new RegExp(`(?<![\\p{L}\\d.,])(\\d{1,2})\\s*(?:x\\s*)?${kindWord(kind)}`, 'iu');

/** "terasa od 20 m2", "balkon (6 m²)", "terrace of 30 sqm", "podrum: 12m2". */
const areaAfterWord = (kind: SpaceKind) =>
  new RegExp(
    `${kindWord(kind)}\\s*(?:[:(\\-–]\\s*)?(?:(?:od|of|me|de|cu|από|от|с|sa|površine|povrsine|approx\\.?|cca\\.?|ca\\.?|~)\\s+)?${NUMBER}\\s*${AREA_UNIT}`,
    'iu',
  );

/**
 * "20 m² of terrace", "12 m² de terasă". The preposition is required: in
 * "Stan 54 m2 terasa" the number is the flat's size, not the terrace's.
 */
const areaBeforeWord = (kind: SpaceKind) =>
  new RegExp(`(?<![\\d.,])${NUMBER}\\s*${AREA_UNIT}\\s+(?:of|de)\\s+${kindWord(kind)}`, 'iu');

/**
 * Most of one kind a description may claim. A larger number next to the word
 * is far more often something else ("kat 7 terasa") than seven terraces.
 */
const MAX_TEXT_COUNT = 5;

/** What a listing's description states outright about one kind. */
export const extractSpaceFromText = (text: string, kind: SpaceKind): { count?: number; area?: number } => {
  const countMatch = text.match(countInText(kind));
  const stated = countMatch ? toCount(Number(countMatch[1])) : undefined;
  const count = stated != null && stated <= MAX_TEXT_COUNT ? stated : undefined;
  const areaMatch = text.match(areaAfterWord(kind)) ?? text.match(areaBeforeWord(kind));
  const area = areaMatch ? toArea(toNumber(areaMatch[1])) : undefined;
  return { ...(count != null && { count }), ...(area != null && { area }) };
};

/** A value already in the mapped record, as a number or a readable string. */
const readMapped = (value: unknown, kind?: SpaceKind): SpaceReading | undefined => {
  if (typeof value === 'number') {
    if (value === 0) return { present: false };
    const count = toCount(value);
    return count != null ? { present: true, count } : undefined;
  }
  if (typeof value === 'boolean') return { present: value };
  return typeof value === 'string' ? parseSpaceValue(value, kind) : undefined;
};

const readMappedArea = (value: unknown): number | undefined => {
  if (typeof value === 'number') return toArea(value);
  if (typeof value !== 'string') return undefined;
  const match = value.match(/\d{1,4}(?:[.,]\d{1,2})?/);
  return match ? toArea(toNumber(match[0])) : undefined;
};

/**
 * The extra-space fields for a listing being imported: what the mapped record
 * says first, then what its description states outright. Only positive,
 * in-range values are returned; "none" is an absent field, as on a listing a
 * seller creates.
 */
export const readExtraSpaces = (
  mapped: Target,
  description: string,
): Partial<Record<ExtraSpaceField, number>> => {
  const out: Partial<Record<ExtraSpaceField, number>> = {};

  for (const kind of KIND_ORDER) {
    const fields = SPACE_FIELDS[kind];
    const reading = readMapped(mapped[fields.count], kind);
    if (reading && !reading.present) continue; // the source said "no"

    const fromText = description ? extractSpaceFromText(description, kind) : {};
    const count = (reading?.present ? reading.count : undefined) ?? fromText.count;
    const area = readMappedArea(mapped[fields.area])
      ?? (reading?.present ? reading.area : undefined)
      ?? fromText.area;

    if (count != null) out[fields.count] = count;
    else if (reading?.present || area != null) out[fields.count] = 1;
    if (area != null) out[fields.area] = area;
  }

  const parkingArea = readMappedArea(mapped.parkingArea);
  if (parkingArea != null) out.parkingArea = parkingArea;

  return out;
};
