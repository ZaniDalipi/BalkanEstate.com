/**
 * Response Sanitizer
 *
 * Strips sensitive fields from API responses to prevent PII leakage.
 * Obfuscates MongoDB ObjectIds so raw database IDs never reach the client.
 * Used across controllers to ensure consistent data minimization.
 */

import { encodeId } from '../../../shared/utils/idObfuscation';
import { resolveTotalArea } from '../../../shared/listing/propertyArea';

/** Fields that should NEVER appear in any public-facing API response */
const ALWAYS_STRIP_FIELDS = ['__v', 'password', 'resetPasswordToken', 'resetPasswordExpires',
  'emailVerificationToken', 'emailVerificationExpires', 'refreshTokens', 'loginHistory',
  'loginAttempts', 'lockUntil', 'lastFailedLogin'] as const;

/** Property snapshot fields that expose creator PII */
const PROPERTY_CREATOR_PII_FIELDS = ['createdByEmail', 'createdByLicenseNumber'] as const;

/** A listing's place in a residence (development, building, entrance, floor, unit). */
const RESIDENCE_LINK_FIELDS = ['developmentId', 'buildingId', 'entranceId', 'floorId', 'unitId'] as const;

/** Fields only needed on property detail pages — strip from list/bulk responses to reduce payload */
const PROPERTY_DETAIL_ONLY_FIELDS = [
  'rentalHistory',        // Only shown in RentalHistorySection (detail page)
  'tenantRequirements',   // Only shown in RentalTermsSection (detail page)
  'visitAvailability',    // Only shown in PropertyInfo (detail page)
  'imagePublicId',        // Internal storage key — never exposed to client
  'floorplanPublicId',    // Internal storage key
  'generatedVideoPublicId', // Internal storage key
] as const;

/**
 * Rounds a coordinate to the specified number of decimal places.
 * 5 decimals ≈ 1.1m accuracy — sufficient for property listings.
 */
const roundCoordinate = (value: number, decimals = 5): number => {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
};

/**
 * Convert raw MongoDB `_id` to an obfuscated `id` field.
 * Handles ObjectId instances and plain hex strings.
 */
const obfuscateId = (obj: any): any => {
  if (!obj || typeof obj !== 'object') return obj;

  const rawId = obj._id;
  if (rawId) {
    // Convert ObjectId or string to encoded form
    const hex = typeof rawId === 'string' ? rawId : String(rawId);
    obj.id = encodeId(hex);
    delete obj._id;
  }

  return obj;
};

/**
 * Strip internal MongoDB fields from any object.
 */
const stripInternalFields = (obj: any): any => {
  if (!obj || typeof obj !== 'object') return obj;

  const cleaned = Array.isArray(obj) ? [...obj] : { ...obj };

  for (const field of ALWAYS_STRIP_FIELDS) {
    delete cleaned[field];
  }

  return cleaned;
};

/**
 * Sanitize a populated seller object.
 * For list views: strip email, phone, licenseNumber.
 * For detail views: keep phone (needed for "Call Seller" button), strip email and licenseNumber.
 */
const sanitizeSeller = (seller: any, context: 'list' | 'detail'): any => {
  if (!seller || typeof seller !== 'object') return seller;

  const cleaned = { ...seller };

  // Obfuscate seller ID
  obfuscateId(cleaned);
  // The agency is linked by its public id too (the listing page opens it with it).
  if (cleaned.agencyId) cleaned.agencyId = encodeId(String(cleaned.agencyId));

  // Always strip email and licenseNumber — frontend never uses these
  delete cleaned.email;
  delete cleaned.licenseNumber;

  // Strip phone from list views only (detail page needs it for "Call Seller" button)
  if (context === 'list') {
    delete cleaned.phone;
  }

  return stripInternalFields(cleaned);
};

/** Who rents the home, and the owner's notes about them, are between the two of them. */
const withoutTenants = (property: any): any => {
  const { currentTenantName: _tenant, currentRentalNotes: _notes, ...cleaned } = property;
  if (Array.isArray(cleaned.rentalHistory)) {
    cleaned.rentalHistory = cleaned.rentalHistory.map(({ tenantName: _name, notes: _entryNotes, ...entry }: any) => entry);
  }
  return cleaned;
};

/**
 * Sanitize a property object for API response.
 *
 * @param property - Raw property object (from .toObject() or .lean())
 * @param context - 'list' for bulk responses, 'detail' for single property views
 */
export const sanitizeProperty = (property: any, context: 'list' | 'detail' = 'list', { forOwner = false } = {}): any => {
  if (!property || typeof property !== 'object') return property;

  const cleaned = forOwner ? { ...property } : withoutTenants(property);

  // Obfuscate property ID
  obfuscateId(cleaned);

  // The residence a listing belongs to: public ids, like every other id sent.
  for (const field of RESIDENCE_LINK_FIELDS) {
    if (cleaned[field]) cleaned[field] = encodeId(String(cleaned[field]));
  }

  // Strip creator PII snapshot fields (frontend never uses these)
  for (const field of PROPERTY_CREATOR_PII_FIELDS) {
    delete cleaned[field];
  }

  // Strip detail-only fields from list responses (reduces payload + hides internal data)
  if (context === 'list') {
    for (const field of PROPERTY_DETAIL_ONLY_FIELDS) {
      delete cleaned[field];
    }
  }

  // Open house / auction bookkeeping is internal; the auction itself is shown
  // (only its essentials in lists, with its public link for the card).
  delete cleaned.nextOpenHouseAt;
  delete cleaned.nextEventAt;
  if (cleaned.auction && typeof cleaned.auction === 'object') {
    const { reminderSentAt: _sent, ...auction } = cleaned.auction;
    cleaned.auction = context === 'list'
      ? { startsAt: auction.startsAt, endsAt: auction.endsAt, mode: auction.mode, startingPrice: auction.startingPrice, url: auction.url }
      : auction;
  }

  // Sanitize the populated seller object
  if (cleaned.sellerId && typeof cleaned.sellerId === 'object') {
    cleaned.sellerId = sanitizeSeller(cleaned.sellerId, context);
  }

  // Round GPS coordinates to 5 decimal places (~1.1m accuracy)
  if (typeof cleaned.lat === 'number') {
    cleaned.lat = roundCoordinate(cleaned.lat);
  }
  if (typeof cleaned.lng === 'number') {
    cleaned.lng = roundCoordinate(cleaned.lng);
  }

  // One official size, decided here.
  //
  // Every property leaving this API passes through this function, so this is
  // the one place that can guarantee each of them states the same total —
  // whichever screen asked, and whether the caller runs the row through a
  // transform or spreads it as it arrived. Doing it per component meant each
  // one could disagree: the same villa read 1500 m² on its detail page and
  // 500 on a card, because the card read the stored field and the page did
  // not. The value is what the stored record says about itself, so a row the
  // schema hook has already normalised is returned unchanged; a row written
  // before the rule is served correctly while the backfill catches up.
  const total = resolveTotalArea(cleaned.propertyType, cleaned);
  if (total > 0 || typeof cleaned.sqft === 'number') cleaned.sqft = total;

  return stripInternalFields(cleaned);
};

/**
 * Sanitize a conversation participant (buyer or seller) for API response.
 * Frontend only needs: name, avatarUrl, role, agencyName.
 */
export const sanitizeParticipant = (participant: any): any => {
  if (!participant || typeof participant !== 'object') return participant;

  const cleaned = { ...participant };

  // Obfuscate participant ID
  obfuscateId(cleaned);

  // Strip PII — frontend conversation transformer only extracts name, avatarUrl, role, agencyName
  delete cleaned.email;
  delete cleaned.phone;

  return stripInternalFields(cleaned);
};

/**
 * Sanitize a conversation object for API response.
 */
export const sanitizeConversation = (conversation: any): any => {
  if (!conversation || typeof conversation !== 'object') return conversation;

  const cleaned = { ...conversation };

  // Obfuscate conversation ID
  obfuscateId(cleaned);

  // Sanitize buyer and seller participants
  if (cleaned.buyerId && typeof cleaned.buyerId === 'object') {
    cleaned.buyerId = sanitizeParticipant(cleaned.buyerId);
  }
  if (cleaned.sellerId && typeof cleaned.sellerId === 'object') {
    cleaned.sellerId = sanitizeParticipant(cleaned.sellerId);
  }

  // Sanitize the nested property's seller if populated
  if (cleaned.propertyId && typeof cleaned.propertyId === 'object') {
    obfuscateId(cleaned.propertyId);
    if (cleaned.propertyId.sellerId && typeof cleaned.propertyId.sellerId === 'object') {
      cleaned.propertyId.sellerId = sanitizeParticipant(cleaned.propertyId.sellerId);
    }
  }

  return stripInternalFields(cleaned);
};
