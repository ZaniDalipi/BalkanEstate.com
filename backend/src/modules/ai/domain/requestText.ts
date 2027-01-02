/**
 * What a browser sends ends up inside a prompt, so it is cut down to what the
 * site itself would send. Otherwise a hand-written request could pass long
 * text (billed per word) or its own instructions, and use the site's Claude
 * account for something else.
 */

/** The languages the site offers for AI texts. Mirrors LANGUAGE_NAMES (NeighborhoodInsights) and LANGUAGES (ListingFormHelpers). */
const ANSWER_LANGUAGES = [
  'English', 'Albanian', 'Macedonian', 'Serbian', 'Croatian', 'Slovenian', 'Bosnian', 'Montenegrin',
  'Bulgarian', 'Romanian', 'Greek', 'Turkish', 'German', 'Italian', 'French',
];

export const isAnswerLanguage = (value: unknown): value is string =>
  typeof value === 'string' && ANSWER_LANGUAGES.includes(value);

const MAX_PLACE_LENGTH = 200;

/** An address, city or country as one short line; '' for anything that isn't text. */
export const placeText = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, MAX_PLACE_LENGTH) : '';

export const isCoordinates = (lat: unknown, lng: unknown): boolean =>
  typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
