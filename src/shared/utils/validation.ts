// Imported from the leaf module rather than the geo barrel: this file is
// pulled into nearly every form, and the barrel would drag the whole
// country/city gazetteer along with it.
import { normalizePlaceName } from '@/shared/geo/normalize';
import { externalHref } from './externalUrl';
import type { FloorplanSpot } from '@/shared/types/property.types';
import type { CityPriceHistory, QuarterlyPricePoint } from '@/shared/types/cityInsights.types';
import {
  COMPLETION_YEAR_HORIZON,
  MIN_COMPLETION_YEAR,
  normalizeConstructionStatus,
} from '@/shared/property/construction';
import {
  PARKING_TYPES,
  attributesForType,
  isAreaAttribute,
  isParkingType,
} from '@/shared/property/typeAttributes';
import { MAX_SPACE_ITEM_AREA, MAX_SPACE_NAME_LENGTH } from '@/shared/property/spaceItems';

/**
 * Input Validation Utilities
 * Provides validation functions for user inputs before API calls
 *
 * Features:
 * - Email validation
 * - Phone number validation
 * - Password strength validation
 * - URL validation
 * - Coordinate validation
 * - Price/number validation
 * - Text sanitization
 */

/**
 * Email validation result
 */
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate email address format
 */
export function validateEmail(email: string): ValidationResult {
  if (!email || typeof email !== 'string') {
    return { isValid: false, error: 'Email is required' };
  }

  const trimmed = email.trim().toLowerCase();

  if (trimmed.length === 0) {
    return { isValid: false, error: 'Email is required' };
  }

  if (trimmed.length > 254) {
    return { isValid: false, error: 'Email is too long' };
  }

  // RFC 5322 compliant email regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: 'Invalid email format' };
  }

  return { isValid: true };
}

/**
 * Validate phone number
 * Supports international formats
 */
export function validatePhone(phone: string): ValidationResult {
  if (!phone || typeof phone !== 'string') {
    return { isValid: false, error: 'Phone number is required' };
  }

  // Remove spaces, dashes, and parentheses
  const cleaned = phone.replace(/[\s\-\(\)\.]/g, '');

  if (cleaned.length === 0) {
    return { isValid: false, error: 'Phone number is required' };
  }

  // Allow optional + prefix and 7-15 digits
  const phoneRegex = /^\+?[0-9]{7,15}$/;

  if (!phoneRegex.test(cleaned)) {
    return { isValid: false, error: 'Invalid phone number format' };
  }

  return { isValid: true };
}

/**
 * Password strength requirements
 */
export interface PasswordRequirements {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecial: boolean;
}

const DEFAULT_PASSWORD_REQUIREMENTS: PasswordRequirements = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false,
};

/**
 * The server's hash reads 72 bytes and ignores the rest. A Latin letter is one
 * byte, a Greek or Cyrillic one is two.
 */
export const isPasswordTooLong = (password: string): boolean => new TextEncoder().encode(password).length > 72;

/**
 * Validate password strength
 */
export function validatePassword(
  password: string,
  requirements: Partial<PasswordRequirements> = {}
): ValidationResult {
  const reqs = { ...DEFAULT_PASSWORD_REQUIREMENTS, ...requirements };

  if (!password || typeof password !== 'string') {
    return { isValid: false, error: 'Password is required' };
  }

  if (password.length < reqs.minLength) {
    return { isValid: false, error: `Password must be at least ${reqs.minLength} characters` };
  }

  if (isPasswordTooLong(password)) {
    return { isValid: false, error: 'Password is too long' };
  }

  if (reqs.requireUppercase && !/[A-Z]/.test(password)) {
    return { isValid: false, error: 'Password must contain an uppercase letter' };
  }

  if (reqs.requireLowercase && !/[a-z]/.test(password)) {
    return { isValid: false, error: 'Password must contain a lowercase letter' };
  }

  if (reqs.requireNumber && !/[0-9]/.test(password)) {
    return { isValid: false, error: 'Password must contain a number' };
  }

  if (reqs.requireSpecial && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { isValid: false, error: 'Password must contain a special character' };
  }

  return { isValid: true };
}

/**
 * Validate URL format
 */
export function validateUrl(url: string, allowedProtocols: string[] = ['http', 'https']): ValidationResult {
  if (!url || typeof url !== 'string') {
    return { isValid: false, error: 'URL is required' };
  }

  const trimmed = url.trim();

  if (trimmed.length === 0) {
    return { isValid: false, error: 'URL is required' };
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.replace(':', '');

    if (!allowedProtocols.includes(protocol)) {
      return { isValid: false, error: `URL must use ${allowedProtocols.join(' or ')} protocol` };
    }

    return { isValid: true };
  } catch {
    return { isValid: false, error: 'Invalid URL format' };
  }
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extract a YouTube video id from watch, youtu.be, shorts, live or embed URLs.
 * Returns null for anything that isn't a YouTube video link.
 */
export function extractYouTubeId(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');

  let id: string | null = null;
  if (host === 'youtu.be') {
    id = url.pathname.slice(1).split('/')[0] || null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [first, second] = url.pathname.split('/').filter(Boolean);
    if (first === 'watch') id = url.searchParams.get('v');
    else if (first === 'embed' || first === 'shorts' || first === 'live') id = second || null;
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/**
 * Validate a video link. Site videos are YouTube links only — video files are
 * never uploaded (storing video is billed by the second and by the GB).
 */
export function validateYouTubeUrl(url: string): ValidationResult {
  if (!url || typeof url !== 'string' || url.trim() === '') {
    return { isValid: false, error: 'Paste a YouTube link' };
  }
  if (url.length > 2048) {
    return { isValid: false, error: 'Link is too long' };
  }
  if (!extractYouTubeId(url)) {
    return { isValid: false, error: 'Only YouTube links are supported (youtube.com or youtu.be)' };
  }
  return { isValid: true };
}

/**
 * Validate geographic coordinates
 */
export function validateCoordinates(lat: number, lng: number): ValidationResult {
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return { isValid: false, error: 'Coordinates must be numbers' };
  }

  if (isNaN(lat) || isNaN(lng)) {
    return { isValid: false, error: 'Invalid coordinates' };
  }

  if (lat < -90 || lat > 90) {
    return { isValid: false, error: 'Latitude must be between -90 and 90' };
  }

  if (lng < -180 || lng > 180) {
    return { isValid: false, error: 'Longitude must be between -180 and 180' };
  }

  return { isValid: true };
}

/**
 * Validate one city panel of the home-page gallery as entered in the admin.
 *
 * The photo is the part worth being strict about. This collection is the only
 * source of the gallery's content — there is no built-in list and no seeded
 * image library behind it — so a panel without a usable photo is not a panel
 * with a gap in it, it is a panel that cannot be drawn. Requiring an `https`
 * URL here also keeps anything but a real image URL out of an `img src`.
 *
 * Uniqueness is checked here too, when the caller can supply the panels that
 * already exist. The gallery identifies a panel by its city and country, so a
 * second panel for the same pair is not a second panel — it is a duplicate
 * competing with the first for the same slot, with whichever photo the draw
 * happens to pick. Matching is on the normalised name, so "Vlorë", "vlore" and
 * " Vlore " all collide with an existing Vlore. It does not guess past that:
 * "Vlora" and "Vlore" are two names this codebase keeps apart elsewhere, and
 * folding them here would refuse a city the gallery does not actually hold.
 */
export function validateCityShowcase(input: {
  city: string;
  country: string;
  searchQuery: string;
  imageUrl: string;
  displayOrder: number | string;
  /** Panels already in the gallery. Omit to skip the uniqueness check. */
  existingPanels?: ReadonlyArray<{ _id?: string; city: string; country: string }>;
  /** Id of the panel being edited, so it never collides with itself. */
  panelId?: string;
}): ValidationResult {
  const city = validateTextLength(String(input.city ?? '').trim(), {
    minLength: 2, maxLength: 80, fieldName: 'City',
  });
  if (!city.isValid) return city;

  const country = validateTextLength(String(input.country ?? '').trim(), {
    minLength: 2, maxLength: 60, fieldName: 'Country',
  });
  if (!country.isValid) return country;

  // What the panel searches when a visitor opens it. An empty one yields a
  // panel that looks right and lands on an unfiltered results page.
  const searchQuery = validateTextLength(String(input.searchQuery ?? '').trim(), {
    minLength: 2, maxLength: 80, fieldName: 'Search term',
  });
  if (!searchQuery.isValid) return searchQuery;

  const imageUrl = String(input.imageUrl ?? '').trim();
  if (!imageUrl) return { isValid: false, error: 'A photo is required' };
  const url = validateUrl(imageUrl, ['https']);
  if (!url.isValid) return url;

  if (!Number.isFinite(Number(input.displayOrder))) {
    return { isValid: false, error: 'Order must be a number' };
  }

  const duplicate = findDuplicateCityPanel(input);
  if (duplicate) {
    return {
      isValid: false,
      error: `${duplicate.city} is already in the gallery — edit that panel instead of adding a second one`,
    };
  }

  return { isValid: true };
}

/** Return a matching existing panel, excluding the panel currently being edited. */
function findDuplicateCityPanel(input: {
  city: string;
  country: string;
  existingPanels?: ReadonlyArray<{ _id?: string; city: string; country: string }>;
  panelId?: string;
}): { city: string } | undefined {
  if (!input.existingPanels) return undefined;

  const city = normalizePlaceName(input.city);
  const country = normalizePlaceName(input.country);

  return input.existingPanels.find((panel) => {
    if (input.panelId && panel._id === input.panelId) return false;
    return normalizePlaceName(panel.city) === city && normalizePlaceName(panel.country) === country;
  });
}

/** Longest image URL we will store. Matches the admin route's own limit. */
const MAX_IMAGE_URL_LENGTH = 2000;
/** Longest photo credit we will store. Matches the admin route's own limit. */
const MAX_IMAGE_CREDIT_LENGTH = 200;

/**
 * Hosts a curated photo URL may name. Mirrors `ALLOWED_PHOTO_HOSTS` in
 * `backend/src/config/imageHosts.ts`, which is also what the production CSP's
 * `imgSrc` is built from — a URL on any other host saves fine and then renders
 * as a blank frame with nothing to explain it.
 */
const mediaCdnHost = ((): string[] => {
  try {
    const raw = import.meta.env.VITE_MEDIA_CDN_URL;
    return raw ? [new URL(raw).hostname.toLowerCase()] : [];
  } catch {
    return [];
  }
})();

/** Our R2 media domain (VITE_MEDIA_CDN_URL) and Wikimedia. */
export const ALLOWED_PHOTO_HOSTS: readonly string[] = [...mediaCdnHost, 'res.cloudinary.com', 'upload.wikimedia.org'];

/** Host-exact, never a suffix match — `upload.wikimedia.org.evil.example` is not it. */
function isAllowedPhotoHost(url: string): boolean {
  try {
    return ALLOWED_PHOTO_HOSTS.includes(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Validate a city photo override as entered in the admin.
 *
 * The same rules the `PUT /admin/city-photos` route applies, stated here so a
 * bad URL is refused inline instead of coming back as a 400. `https` only:
 * this URL is written into an `img src` served to every visitor, and the
 * lengths are the column limits — a URL the server would truncate is worse
 * than one it rejects.
 */
export function validateCityPhoto(input: {
  city: string;
  country: string;
  imageUrl: string;
  imageCredit?: string;
}): ValidationResult {
  const city = validateTextLength(String(input.city ?? '').trim(), {
    minLength: 2, maxLength: 80, fieldName: 'City',
  });
  if (!city.isValid) return city;

  const country = validateTextLength(String(input.country ?? '').trim(), {
    minLength: 2, maxLength: 60, fieldName: 'Country',
  });
  if (!country.isValid) return country;

  const imageUrl = String(input.imageUrl ?? '').trim();
  if (!imageUrl) return { isValid: false, error: 'A photo is required' };
  if (imageUrl.length > MAX_IMAGE_URL_LENGTH) {
    return { isValid: false, error: 'Image URL is too long' };
  }
  const url = validateUrl(imageUrl, ['https']);
  if (!url.isValid) return url;
  if (!isAllowedPhotoHost(imageUrl)) {
    return {
      isValid: false,
      error: `Photos can only be linked from: ${ALLOWED_PHOTO_HOSTS.join(', ')}. Upload the file instead and it will be hosted for you.`,
    };
  }

  const credit = String(input.imageCredit ?? '').trim();
  if (credit.length > MAX_IMAGE_CREDIT_LENGTH) {
    return { isValid: false, error: `Credit must be ${MAX_IMAGE_CREDIT_LENGTH} characters or fewer` };
  }

  return { isValid: true };
}

/**
 * Validate one villa destination as entered in the admin.
 *
 * Lives here rather than in the admin component so the rules are stated once:
 * the same shape is written by the admin form, seeded by the import action and
 * read by the home-page corridor, and a bad row shows up as a card that
 * navigates nowhere or a map that flies somewhere absurd.
 */
export function validateVillaDestination(input: {
  name: string;
  query: string;
  country: string;
  lat: number | string;
  lng: number | string;
  zoom: number | string;
}): ValidationResult {
  const name = validateTextLength(String(input.name ?? '').trim(), {
    minLength: 2, maxLength: 80, fieldName: 'Name',
  });
  if (!name.isValid) return name;

  // `query` is what the villas page searches on. An empty one yields a card
  // that looks fine and lands on an unfiltered page, so it is required even
  // though the corridor would happily render without it.
  const query = validateTextLength(String(input.query ?? '').trim(), {
    minLength: 2, maxLength: 80, fieldName: 'Search term',
  });
  if (!query.isValid) return query;

  const country = validateTextLength(String(input.country ?? '').trim(), {
    minLength: 2, maxLength: 60, fieldName: 'Country',
  });
  if (!country.isValid) return country;

  const lat = Number(input.lat);
  const lng = Number(input.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { isValid: false, error: 'Latitude and longitude must be numbers' };
  }
  const coords = validateCoordinates(lat, lng);
  if (!coords.isValid) return coords;

  const zoom = Number(input.zoom);
  if (!Number.isFinite(zoom) || zoom < 1 || zoom > 20) {
    return { isValid: false, error: 'Zoom must be between 1 and 20' };
  }

  return { isValid: true };
}

/**
 * Validate price/currency value
 */
export function validatePrice(
  price: number | string,
  options: { min?: number; max?: number; allowZero?: boolean } = {}
): ValidationResult {
  const { min = 0, max = 1000000000, allowZero = false } = options;

  const numPrice = typeof price === 'string' ? parseFloat(price) : price;

  if (isNaN(numPrice)) {
    return { isValid: false, error: 'Price must be a valid number' };
  }

  if (!allowZero && numPrice === 0) {
    return { isValid: false, error: 'Price cannot be zero' };
  }

  if (numPrice < min) {
    return { isValid: false, error: `Price must be at least ${min}` };
  }

  if (numPrice > max) {
    return { isValid: false, error: `Price cannot exceed ${max.toLocaleString()}` };
  }

  return { isValid: true };
}

/**
 * Validate text length
 */
export function validateTextLength(
  text: string,
  options: { minLength?: number; maxLength?: number; fieldName?: string } = {}
): ValidationResult {
  const { minLength = 0, maxLength = 10000, fieldName = 'Text' } = options;

  if (!text || typeof text !== 'string') {
    if (minLength > 0) {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true };
  }

  const trimmed = text.trim();

  if (trimmed.length < minLength) {
    return { isValid: false, error: `${fieldName} must be at least ${minLength} characters` };
  }

  if (trimmed.length > maxLength) {
    return { isValid: false, error: `${fieldName} cannot exceed ${maxLength} characters` };
  }

  return { isValid: true };
}

/**
 * Validate property title
 */
export function validatePropertyTitle(title: string): ValidationResult {
  return validateTextLength(title, {
    minLength: 5,
    maxLength: 200,
    fieldName: 'Property title',
  });
}

/**
 * Validate property description. It is optional, and may be as short as the seller likes.
 */
export function validatePropertyDescription(description: string): ValidationResult {
  return validateTextLength(description, {
    maxLength: 5000,
    fieldName: 'Description',
  });
}

/**
 * Validate name (first name, last name, etc.)
 */
export function validateName(name: string, fieldName = 'Name'): ValidationResult {
  if (!name || typeof name !== 'string') {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const trimmed = name.trim();

  if (trimmed.length < 2) {
    return { isValid: false, error: `${fieldName} must be at least 2 characters` };
  }

  if (trimmed.length > 100) {
    return { isValid: false, error: `${fieldName} is too long` };
  }

  // Allow letters, spaces, hyphens, apostrophes
  const nameRegex = /^[a-zA-ZÀ-ÿ\s\-']+$/;

  if (!nameRegex.test(trimmed)) {
    return { isValid: false, error: `${fieldName} contains invalid characters` };
  }

  return { isValid: true };
}

/** Values the API can hand us in a name field that must never be rendered as one. */
const NAME_PLACEHOLDERS = new Set([
  'undefined',
  'null',
  'nan',
  'n/a',
  'na',
  '-',
  'unknown',
  'unnamed',
  'no name',
  'deleted user',
]);

/**
 * Validate a seller / agency name for *display*.
 *
 * Deliberately more permissive than `validateName`: this guards a value we only
 * ever render, and BalkanEstate spans Latin, Cyrillic and Greek scripts, while
 * agency names legitimately carry digits and punctuation ("RE/MAX 21", "Dom 4U").
 * What it does reject is the set of values that would otherwise leak onto a card:
 * empty strings, stringified `undefined`/`null` placeholders, raw database ids,
 * and anything long enough to be a description rather than a name.
 */
export function validateSellerDisplayName(name: unknown): ValidationResult {
  if (typeof name !== 'string') {
    return { isValid: false, error: 'Seller name is required' };
  }

  const trimmed = sanitizeText(name);

  if (trimmed.length === 0) {
    return { isValid: false, error: 'Seller name is required' };
  }

  if (trimmed.length > 100) {
    return { isValid: false, error: 'Seller name is too long' };
  }

  if (NAME_PLACEHOLDERS.has(trimmed.toLowerCase())) {
    return { isValid: false, error: 'Seller name is a placeholder value' };
  }

  // A populated seller was expected but an unpopulated id came through instead:
  // a 24-char Mongo hex, or the 16-char base64url id the API returns in its
  // place. The second shape is only rejected when it also carries an
  // identifier's tell — a digit, an underscore/hyphen, or an interior capital —
  // so a genuinely long single-word surname still renders.
  const looksLikeObjectId = /^[a-f0-9]{24}$/i.test(trimmed);
  const looksLikeEncodedId =
    /^[A-Za-z0-9_-]{16}$/.test(trimmed) &&
    (/[\d_-]/.test(trimmed) || /[A-Z]/.test(trimmed.slice(1)));
  if (looksLikeObjectId || looksLikeEncodedId) {
    return { isValid: false, error: 'Seller name looks like an identifier' };
  }

  // Must contain at least one letter in any script — digits and punctuation
  // alone ("---", "0000") are never a name.
  if (!/\p{L}/u.test(trimmed)) {
    return { isValid: false, error: 'Seller name must contain letters' };
  }

  return { isValid: true };
}

/**
 * Sanitize text input (remove potential XSS)
 */
export function sanitizeText(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  return text
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

/**
 * Validate and sanitize search query
 */
export function validateSearchQuery(query: string): { isValid: boolean; sanitized: string; error?: string } {
  if (!query || typeof query !== 'string') {
    return { isValid: true, sanitized: '' };
  }

  const sanitized = sanitizeText(query).substring(0, 200);

  return { isValid: true, sanitized };
}

/**
 * Validate property area (square meters)
 */
export function validateArea(area: number | string): ValidationResult {
  const numArea = typeof area === 'string' ? parseFloat(area) : area;

  if (isNaN(numArea)) {
    return { isValid: false, error: 'Area must be a valid number' };
  }

  if (numArea <= 0) {
    return { isValid: false, error: 'Area must be greater than 0' };
  }

  if (numArea > 1000000) {
    return { isValid: false, error: 'Area value is too large' };
  }

  return { isValid: true };
}

/**
 * Validate year built
 */
export function validateYearBuilt(year: number | string): ValidationResult {
  const numYear = typeof year === 'string' ? parseInt(year, 10) : year;
  const currentYear = new Date().getFullYear();

  if (isNaN(numYear)) {
    return { isValid: false, error: 'Year must be a valid number' };
  }

  if (numYear < 1800) {
    return { isValid: false, error: 'Year built seems too old' };
  }

  if (numYear > currentYear + 5) {
    return { isValid: false, error: 'Year built cannot be in the far future' };
  }

  return { isValid: true };
}

/**
 * Validate the attributes a listing carries against the type it is filed
 * under.
 *
 * Two different failures, kept apart on purpose:
 *
 *   - An attribute the type does not have (bedrooms on a garage) is *not* an
 *     error. `stripAttributesForType` drops it on the way to storage, because
 *     a client sending a field the type ignores is sloppy rather than
 *     hostile, and failing a whole listing over it helps nobody.
 *   - An attribute the type *does* have, carrying a value that is not a
 *     count — negative, fractional, absurd — is an error, because storing it
 *     would put "-3 offices" on a page.
 *
 * The counts share one bound: nothing here is a number of rooms, spaces or
 * WCs beyond `MAX_ATTRIBUTE_COUNT`, and anything larger is a typo rather than
 * a very large building. Areas are bounded separately — see
 * `MAX_ATTRIBUTE_AREA`.
 */
export const MAX_ATTRIBUTE_COUNT = 999;

/**
 * The largest area a listing may claim, in m² — 100 hectares.
 *
 * A villa's land runs to thousands of square metres, so the count bound would
 * reject an honest plot; still bounded, because a plot the size of a city is a
 * mistyped digit. Mirrors the backend's `MAX_ATTRIBUTE_AREA`.
 */
export const MAX_ATTRIBUTE_AREA = 1_000_000;

/**
 * Which attribute was rejected, so the form can paint that field red instead
 * of reporting the failure against the property type — an error keyed on a
 * field the form does not render is one the seller never sees.
 */
export interface TypeAttributeValidation extends ValidationResult {
  attribute?: string;
}

export function validateTypeAttributes(
  propertyType: unknown,
  input: Record<string, unknown>,
): TypeAttributeValidation {
  for (const attribute of attributesForType(propertyType)) {
    const value = input[attribute];
    if (value === undefined || value === null || value === '') continue;

    if (attribute === 'parkingType') {
      if (!isParkingType(value)) {
        return { isValid: false, attribute, error: `Parking type must be one of: ${PARKING_TYPES.join(', ')}` };
      }
      continue;
    }

    const measured = typeof value === 'string' ? Number(value.trim()) : value;
    if (typeof measured !== 'number' || !Number.isFinite(measured)) {
      return { isValid: false, attribute, error: `${attribute} must be a number` };
    }
    // Areas are measured, counts are counted. Only the counts have to be whole:
    // an open-plan floor really can be 102.5 m², and rejecting that told the
    // seller "please fix the errors" while naming nothing they could fix.
    if (!isAreaAttribute(attribute) && !Number.isInteger(measured)) {
      return { isValid: false, attribute, error: `${attribute} must be a whole number` };
    }
    if (measured < 0) {
      return { isValid: false, attribute, error: `${attribute} cannot be negative` };
    }
    const max = isAreaAttribute(attribute) ? MAX_ATTRIBUTE_AREA : MAX_ATTRIBUTE_COUNT;
    if (measured > max) {
      return { isValid: false, attribute, error: `${attribute} cannot be more than ${max}` };
    }
  }

  return { isValid: true };
}

/**
 * Validate an expected completion year for an under-construction listing.
 *
 * Deliberately permissive: a handover date is the seller's own estimate, and
 * some of them are years out while others have already slipped. The check is
 * "is this a year at all" (a whole number inside `MIN_COMPLETION_YEAR` ..
 * `currentYear + COMPLETION_YEAR_HORIZON`), not a judgement about the plan.
 */
export function validateCompletionYear(
  year: number | string,
  options: { now?: Date } = {}
): ValidationResult {
  const numYear = typeof year === 'string' ? parseInt(year.trim(), 10) : year;
  const maxYear = (options.now ?? new Date()).getFullYear() + COMPLETION_YEAR_HORIZON;

  if (typeof numYear !== 'number' || !Number.isFinite(numYear)) {
    return { isValid: false, error: 'Completion year must be a valid number' };
  }

  if (!Number.isInteger(numYear)) {
    return { isValid: false, error: 'Completion year must be a whole year' };
  }

  if (numYear < MIN_COMPLETION_YEAR || numYear > maxYear) {
    return {
      isValid: false,
      error: `Completion year must be between ${MIN_COMPLETION_YEAR} and ${maxYear}`,
    };
  }

  return { isValid: true };
}

/**
 * Validate the construction pair as a unit.
 *
 * The two fields only mean something together, so checking them field by field
 * in the form would miss the combinations. The completion year is **optional**:
 * "under construction, date not announced" is a listing a seller may publish.
 * What is not allowed is a year that is not a year — that would store a badge
 * with unreadable text on it.
 *
 * A year supplied alongside `ready` is not an error either — the write path
 * drops it, the same way toggling the switch off in the form does.
 */
export function validateConstruction(
  input: { constructionStatus?: unknown; expectedCompletionYear?: unknown },
  options: { now?: Date } = {}
): ValidationResult {
  if (normalizeConstructionStatus(input?.constructionStatus) === 'ready') {
    return { isValid: true };
  }

  const year = input?.expectedCompletionYear;
  if (year === undefined || year === null || year === '') {
    return { isValid: true };
  }

  return validateCompletionYear(year as number | string, options);
}

/**
 * Validate number of rooms/bedrooms/bathrooms
 */
export function validateRoomCount(count: number | string, fieldName = 'Count'): ValidationResult {
  const numCount = typeof count === 'string' ? parseInt(count, 10) : count;

  if (isNaN(numCount)) {
    return { isValid: false, error: `${fieldName} must be a valid number` };
  }

  if (numCount < 0) {
    return { isValid: false, error: `${fieldName} cannot be negative` };
  }

  if (numCount > 100) {
    return { isValid: false, error: `${fieldName} value seems too high` };
  }

  return { isValid: true };
}

// ── Floor plan photo spots ────────────────────────────────────────────────

/** Most floor plans one listing can have (mirrors the backend schema). */
export const MAX_FLOORPLANS = 10;
/** Longest floor plan label ("Floor 1", "Attic", "Basement"…). */
export const MAX_FLOORPLAN_LABEL = 40;

/** Wrap any angle into whole degrees 0–359 (clockwise from "up" on the plan). */
export function normalizeAngle(deg: number): number {
  return ((Math.round(deg) % 360) + 360) % 360;
}

/**
 * A photo's floor plan spot: x/y are percentages of the plan (0–100) and
 * angle is the camera direction in degrees. Mirrors the backend sub-schema.
 */
export function validateFloorplanSpot(spot: unknown): ValidationResult {
  if (!spot || typeof spot !== 'object') {
    return { isValid: false, error: 'Photo spot must be an object' };
  }
  const { x, y, angle } = spot as Record<string, unknown>;
  const inRange = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
  if (!inRange(x) || !inRange(y)) {
    return { isValid: false, error: 'Photo spot must lie on the floor plan' };
  }
  if (typeof angle !== 'number' || !Number.isFinite(angle)) {
    return { isValid: false, error: 'Photo spot needs a camera direction' };
  }
  const { floor } = spot as Record<string, unknown>;
  if (floor !== undefined && !(Number.isInteger(floor) && (floor as number) >= 0 && (floor as number) < MAX_FLOORPLANS)) {
    return { isValid: false, error: 'Photo spot is on an unknown floor' };
  }
  return { isValid: true };
}

/**
 * Coerce a spot read from the API into a valid one, or drop it: positions
 * are clamped onto the plan, a missing direction faces up, anything that
 * isn't a pair of numbers is discarded.
 */
export function sanitizeFloorplanSpot(spot: unknown): FloorplanSpot | undefined {
  if (!spot || typeof spot !== 'object') return undefined;
  const { x, y, angle } = spot as Record<string, unknown>;
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
    return undefined;
  }
  const clamp = (v: number) => Math.min(100, Math.max(0, v));
  const { floor } = spot as Record<string, unknown>;
  const result: FloorplanSpot = {
    x: clamp(x),
    y: clamp(y),
    angle: typeof angle === 'number' && Number.isFinite(angle) ? normalizeAngle(angle) : 0,
    ...(typeof floor === 'number' && Number.isInteger(floor) && floor > 0 ? { floor } : {}),
  };
  return validateFloorplanSpot(result).isValid ? result : undefined;
}

/**
 * Is a listing's paid promotion running right now?
 *
 * Read at the API-ingestion boundary, so it is strict about what came back:
 * the flag alone is not enough — an `isPromoted` listing whose end date is
 * missing, unparsable or already past is an expired promotion, not a live
 * one. Accepts epoch milliseconds or an ISO date string (older payloads
 * serialised the date). Never throws.
 */
export function validateActivePromotion(
  listing: { isPromoted?: unknown; promotionEndDate?: unknown } | null | undefined,
  now: number = Date.now()
): ValidationResult {
  if (!listing || listing.isPromoted !== true) {
    return { isValid: false, error: 'Listing is not promoted' };
  }
  const raw = listing.promotionEndDate;
  const end = typeof raw === 'number'
    ? raw
    : typeof raw === 'string' && raw.trim() !== ''
      ? Date.parse(raw)
      : NaN;
  if (!Number.isFinite(end)) {
    return { isValid: false, error: 'Promotion end date is missing or invalid' };
  }
  if (end <= now) {
    return { isValid: false, error: 'Promotion has ended' };
  }
  return { isValid: true };
}

export default {
  validateEmail,
  validatePhone,
  validatePassword,
  validateUrl,
  validateCoordinates,
  validateActivePromotion,
  validatePrice,
  validateTextLength,
  validatePropertyTitle,
  validatePropertyDescription,
  validateName,
  sanitizeText,
  validateSearchQuery,
  validateArea,
  validateYearBuilt,
  validateCompletionYear,
  validateConstruction,
  validateTypeAttributes,
  validateRoomCount,
  validateFloorplanSpot,
  sanitizeFloorplanSpot,
};

/**
 * An optional calendar date from a date input (yyyy-mm-dd) that must be today
 * or later. Empty is valid: the field is optional.
 */
export function validateNotPastDate(value: string, today: Date = new Date()): ValidationResult {
  const trimmed = (value ?? '').trim();
  if (trimmed === '') return { isValid: true };

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const parsed = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  // new Date() rolls 2026-02-31 over to March; a real date keeps its month.
  if (!match || !parsed || parsed.getMonth() !== Number(match[2]) - 1) {
    return { isValid: false, error: 'Enter a valid date' };
  }

  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (parsed.getTime() < startOfToday.getTime()) {
    return { isValid: false, error: 'Date cannot be in the past' };
  }
  return { isValid: true };
}

/**
 * Dock items (`components/ui/mac-os-dock`): every item needs a unique, non-empty
 * id, a visible name and an icon. The dock drops the bad ones instead of
 * failing, so a single bad entry never hides the rest.
 */
export function validateDockApp(app: { id?: unknown; name?: unknown; icon?: unknown }): ValidationResult {
  if (typeof app.id !== 'string' || app.id.trim() === '') {
    return { isValid: false, error: 'Dock item needs a non-empty id' };
  }
  if (typeof app.name !== 'string' || app.name.trim() === '') {
    return { isValid: false, error: `Dock item "${app.id}" needs a name` };
  }
  if (app.icon === undefined || app.icon === null || app.icon === '') {
    return { isValid: false, error: `Dock item "${app.id}" needs an icon` };
  }
  return { isValid: true };
}

const PRICE_HISTORY_SOURCES: ReadonlyArray<CityPriceHistory['dataSource']> = ['bis', 'estimated'];
const PERIOD_PATTERN = /^(\d{4})-Q([1-4])$/;

/**
 * The shape of a city price history response (`GET /cities/history/:city/:country`).
 * Checked at the API-ingestion boundary; individual points are cleaned by
 * `sanitizeCityPriceHistory`.
 */
export function validateCityPriceHistory(data: unknown): ValidationResult {
  if (!data || typeof data !== 'object') return { isValid: false, error: 'Price history must be an object' };
  const { city, country, dataSource, history } = data as Record<string, unknown>;
  if (typeof city !== 'string' || typeof country !== 'string') {
    return { isValid: false, error: 'Price history is missing its city' };
  }
  if (!PRICE_HISTORY_SOURCES.includes(dataSource as CityPriceHistory['dataSource'])) {
    return { isValid: false, error: 'Price history has an unknown source' };
  }
  if (!Array.isArray(history)) return { isValid: false, error: 'Price history has no quarters' };
  return { isValid: true };
}

/** One quarter from the API, or undefined when it isn't a usable price point. */
export function sanitizeQuarterlyPricePoint(point: unknown): QuarterlyPricePoint | undefined {
  if (!point || typeof point !== 'object') return undefined;
  const { period, pricePerSqm, indexValue, recorded, sampleCount, complete } = point as Record<string, unknown>;
  const match = typeof period === 'string' ? PERIOD_PATTERN.exec(period) : null;
  if (!match) return undefined;
  if (typeof pricePerSqm !== 'number' || !Number.isFinite(pricePerSqm) || pricePerSqm <= 0) return undefined;
  return {
    period: period as string,
    year: Number(match[1]),
    quarter: Number(match[2]),
    pricePerSqm,
    indexValue: typeof indexValue === 'number' && Number.isFinite(indexValue) ? indexValue : 0,
    recorded: recorded === true,
    ...(typeof sampleCount === 'number' && Number.isInteger(sampleCount) && sampleCount > 0 ? { sampleCount } : {}),
    ...(typeof complete === 'boolean' ? { complete } : {}),
  };
}

/**
 * A price history response made safe to render: unusable quarters dropped,
 * one point per quarter in time order, the recorded count recomputed from the
 * points, and the source link kept only when it is an https URL. Returns null
 * when the response isn't a price history at all.
 */
export function sanitizeCityPriceHistory(data: unknown): CityPriceHistory | null {
  if (!validateCityPriceHistory(data).isValid) return null;
  const raw = data as Record<string, unknown> & { history: unknown[] };

  const byPeriod = new Map<string, QuarterlyPricePoint>();
  for (const item of raw.history) {
    const point = sanitizeQuarterlyPricePoint(item);
    if (point) byPeriod.set(point.period, point);
  }
  const history = [...byPeriod.values()].sort((a, b) => a.year - b.year || a.quarter - b.quarter);
  const fredUrl = typeof raw.fredUrl === 'string' && validateUrl(raw.fredUrl, ['https']).isValid ? raw.fredUrl : null;

  return {
    city: raw.city as string,
    country: raw.country as string,
    countryCode: typeof raw.countryCode === 'string' ? raw.countryCode : '',
    history,
    dataSource: raw.dataSource as CityPriceHistory['dataSource'],
    recordedQuarters: history.filter((p) => p.recorded).length,
    bisSeriesId: typeof raw.bisSeriesId === 'string' ? raw.bisSeriesId : null,
    fredUrl,
    lastUpdated: typeof raw.lastUpdated === 'string' ? raw.lastUpdated : '',
  };
}

// ─── Dates (dd/mm/yyyy) and clock times (hh:mm, 24-hour) ─────────────────────

/**
 * A field check with a translation key (`common:validation.<code>`) and its
 * values, so a form can show the reason in the visitor's language; `error`
 * is the English text, also the `defaultValue`.
 */
export interface FieldCheck extends ValidationResult {
  code?: 'dateIncomplete' | 'dateNotReal' | 'dateTooEarly' | 'dateTooLate' | 'timeInvalid' | 'timePassed' | 'required' | 'minLength' | 'maxLength' | 'email' | 'webAddress';
  params?: Record<string, string | number>;
}

const fail = (code: NonNullable<FieldCheck['code']>, error: string, params?: FieldCheck['params']): FieldCheck =>
  ({ isValid: false, code, error, ...(params ? { params } : {}) });

const pad2 = (n: number) => String(n).padStart(2, '0');
const dmyOf = (d: Date) => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * A date typed as dd/mm/yyyy: complete, real (no 31/04, no 29/02/2027) and,
 * when given, between `min` and `max` (whole days, local time). Empty is valid
 * — pair it with a "required" check where the date is needed.
 */
export function validateDmyDate(value: string, range: { min?: Date; max?: Date } = {}): FieldCheck {
  const v = (value ?? '').trim();
  if (v === '') return { isValid: true };
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  if (!m) return fail('dateIncomplete', 'Enter the date as dd/mm/yyyy');
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(year, month - 1, day);
  // new Date() rolls 31/04 into May; a real date keeps its day and month.
  if (month < 1 || month > 12 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return fail('dateNotReal', "This date doesn't exist. Check the day and the month.");
  }
  if (range.min && date < startOfDay(range.min)) {
    return fail('dateTooEarly', 'Choose {{date}} or later', { date: dmyOf(range.min) });
  }
  if (range.max && date > startOfDay(range.max)) {
    return fail('dateTooLate', 'Choose {{date}} or earlier', { date: dmyOf(range.max) });
  }
  return { isValid: true };
}

/** A text somebody typed: whether it is there (when `required`), and how long it is. */
export function validateTextField(value: string, { required = false, min = 1, max }: { required?: boolean; min?: number; max: number }): FieldCheck {
  const { length } = (value ?? '').trim();
  if (length === 0) return required ? fail('required', 'This field is required') : { isValid: true };
  if (length < min) return fail('minLength', 'Minimum {{count}} characters required', { count: min });
  if (length > max) return fail('maxLength', 'Maximum {{count}} characters allowed', { count: max });
  return { isValid: true };
}

/** A web page's address, with or without its https://. Empty is valid. */
export function validateWebAddressField(value: string): FieldCheck {
  const typed = (value ?? '').trim();
  if (!typed) return { isValid: true };
  const href = externalHref(typed);
  return href && /\S\.\S/.test(new URL(href).hostname) ? { isValid: true } : fail('webAddress', 'Enter a web address, for example www.example.com');
}

/** An email address; empty is valid unless `required`. */
export function validateEmailField(value: string, required = false): FieldCheck {
  if (!(value ?? '').trim()) return required ? fail('required', 'This field is required') : { isValid: true };
  return validateEmail(value).isValid && /\.[^.@]+$/.test(value.trim()) ? { isValid: true } : fail('email', 'Please enter a valid email address');
}

/** A clock time hh:mm on a 24-hour clock, 00:00–23:59. Empty is valid. */
export function validateClockTime(value: string): FieldCheck {
  const v = (value ?? '').trim();
  if (v === '') return { isValid: true };
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? { isValid: true } : fail('timeInvalid', 'Enter the time as hh:mm, from 00:00 to 23:59');
}

/** A start time hh:mm on `day` (yyyy-mm-dd) that is still to come, on the visitor's clock. Valid while either is missing. */
export function validateUpcomingTime(day: string, time: string, now: Date = new Date()): FieldCheck {
  const typed = validateClockTime(time);
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!typed.isValid || !date || !time) return typed;
  const [hours, minutes] = time.split(':').map(Number);
  const start = new Date(Number(date[1]), Number(date[2]) - 1, Number(date[3]), hours, minutes);
  return start.getTime() > now.getTime() ? { isValid: true } : fail('timePassed', 'This time has already passed. Choose a later one.');
}

/** Digits only (no minus, no decimal, no "e"), at most `maxDigits` of them. */
export function digitsOnly(value: string, maxDigits: number): string {
  return (value ?? '').replace(/\D/g, '').slice(0, maxDigits);
}

/**
 * A typed web address with its scheme filled in: "bank.com/a" →
 * "https://bank.com/a". http(s) is kept; another scheme ("javascript:") is
 * returned as it is so an http(s) check refuses it. Mirrors
 * backend/src/utils/withHttps.ts.
 */
export function withHttps(raw: string): string {
  const v = (raw ?? '').trim();
  if (v === '' || /^https?:\/\//i.test(v)) return v;
  if (v.startsWith('//')) return `https:${v}`;
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(v)) return v;
  return `https://${v}`;
}

/** Why one listed space was turned down, keyed for translation. */
export interface SpaceItemCheck extends ValidationResult {
  code?: 'nameTooLong' | 'nameInvalid' | 'areaInvalid';
}

/**
 * One balcony, terrace, basement or parking spot as the seller entered it:
 * an optional name of at most `MAX_SPACE_NAME_LENGTH` characters with no
 * control characters, and an optional area between 0 and
 * `MAX_SPACE_ITEM_AREA` m². The server applies the same rule.
 */
export function validateSpaceItem(item: { name?: unknown; area?: unknown }): SpaceItemCheck {
  const name = typeof item.name === 'string' ? item.name.trim() : '';
  if (item.name !== undefined && typeof item.name !== 'string') {
    return { isValid: false, code: 'nameInvalid', error: 'The name must be text.' };
  }
  if (name.length > MAX_SPACE_NAME_LENGTH) {
    return { isValid: false, code: 'nameTooLong', error: `Use at most ${MAX_SPACE_NAME_LENGTH} characters.` };
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f<>]/.test(name)) {
    return { isValid: false, code: 'nameInvalid', error: 'Use letters, numbers and ordinary punctuation.' };
  }
  const area = item.area;
  if (area !== undefined && area !== null && area !== 0) {
    if (typeof area !== 'number' || !Number.isFinite(area) || area < 0 || area > MAX_SPACE_ITEM_AREA) {
      return { isValid: false, code: 'areaInvalid', error: `Enter an area between 0 and ${MAX_SPACE_ITEM_AREA} m².` };
    }
  }
  return { isValid: true };
}
