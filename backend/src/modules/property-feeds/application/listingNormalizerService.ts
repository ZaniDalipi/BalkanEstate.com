import { Types } from 'mongoose';
import type { IListingSource } from '../infrastructure/models/ListingSource';
import type { IProperty, IPropertyImage } from '../../properties/models';
import type { RawListing } from '../infrastructure/adapters';
import { geocodeAddressWithRateLimit, geocodeFreeformWithRateLimit } from '../../geo';
import { geocodeListing } from '../domain/attributes/geocodeListing';
import { uploadFromUrl } from '../../media';
import { canonicalCity, canonicalCountry } from '../../../shared/places/location';
import { resolveLocation } from '../domain/attributes/resolveLocation';
import { readExtraSpaces } from '../domain/attributes/extraSpaces';
import { TYPE_ATTRIBUTES, normalizeTypeAttributes } from '../../../shared/listing/typeAttributes';
import { User } from '../../users/models';
import { cronLogger } from '../../../infrastructure/logging/logger';
import { cleanAddressString } from '../domain/feedFields/address';
import { amenityNames, categorizeAmenities } from '../domain/feedFields/amenities';
import { mapCondition, mapEnergyRating, mapFurnishing, mapHeatingType, mapOrientation, mapViewType } from '../domain/feedFields/homeDetails';
import { mapListingType, resolvePropertyType } from '../domain/feedFields/listingKind';
import { collectImageUrls, extractMappedFields } from '../domain/feedFields/mapFields';
import { extractBathsFromText, extractBedsFromText, extractSqftFromText, parseFloatLoose, parseInt0 } from '../domain/feedFields/numbersFromText';
import { extractPriceFromText, parsePrice } from '../domain/feedFields/price';
import { EXTERNAL_SELLER_EMAIL, getExternalSellerId } from './externalSeller';

interface NormalizeOptions {
  rehostImages?: boolean;
}

const knownPropertyKeys = new Set<string>([
  'title', 'description', 'address', 'city', 'country', 'price', 'beds', 'baths', 'livingRooms',
  'sqft', 'yearBuilt', 'parking', 'lat', 'lng', 'propertyType', 'listingType', 'imageUrl',
  'images', 'amenities', 'floorNumber', 'totalFloors', 'furnishing', 'heatingType', 'condition',
  'viewType', 'energyRating', 'orientation', 'rentPeriod', 'securityDeposit', 'isNegotiable',
  'tourUrl', 'virtualTour360Url', 'videoUrl', 'distanceToCenter', 'distanceToSea',
  'distanceToSchool', 'distanceToHospital', 'specialFeatures', 'materials', 'floorplanUrl',
  'minimumLeaseDuration', 'maximumLeaseDuration', 'availableFrom', 'utilitiesIncluded',
  'internetIncluded', 'tenantRequirements', 'maxOccupants', 'propertyId',
  'balconies', 'balconyArea', 'terraces', 'terraceArea', 'basementRooms', 'basementArea', 'parkingArea',
]);

/**
 * Convert an adapter's RawListing into a `Property` document.
 * The result is `Partial<IProperty>` because the orchestrator merges
 * required defaults (sellerId, status, …) at upsert time.
 */
export const normalize = async (
  raw: RawListing,
  source: IListingSource,
  opts: NormalizeOptions = {}
): Promise<Partial<IProperty>> => {
  const mapped = extractMappedFields(raw, source);

  let parsedPrice = parsePrice(mapped.price);
  // Reject implausible prices from the field map (e.g. price field actually
  // pointed at year/zip/area). Real listing prices are between €100 and €100M.
  if (parsedPrice && (parsedPrice.price < 100 || parsedPrice.price > 100_000_000)) {
    parsedPrice = null;
  }
  // Conservative fallback: scan description and title for price patterns.
  if (!parsedPrice && typeof mapped.description === 'string') {
    parsedPrice = extractPriceFromText(mapped.description);
  }
  if (!parsedPrice && typeof mapped.title === 'string') {
    parsedPrice = extractPriceFromText(mapped.title);
  }

  // Determine listing type: explicit field → title/description text scan → price hint → default sale.
  const explicitListing = mapListingType(mapped.listingType)
    ?? mapListingType(mapped.title)
    ?? mapListingType(mapped.description);
  const listingType: IProperty['listingType'] =
    explicitListing ?? (parsedPrice?.isRent ? 'rent' : 'sale');

  const propertyType = resolvePropertyType(mapped) ?? 'other';

  // City / country / street / coordinates, matched to the places our app knows.
  const location = resolveLocation(mapped, raw.url);
  let lat = location.lat ?? null;
  let lng = location.lng ?? null;
  const city = location.city;
  const country = location.country;

  // Build the address string. Clear it if it only contains city/country names so
  // we don't store "Tirana, Albania" as a street address.
  const rawAddress = cleanAddressString(location.address);
  let address: string | undefined;
  if (rawAddress) {
    const parts = rawAddress.split(',').map(p => p.trim()).filter(Boolean);
    const allPartsAreLocations = parts.length > 0 && parts.every(p => {
      return canonicalCity(p) !== undefined || canonicalCountry(p) !== undefined
        || (city && p.toLowerCase() === city.toLowerCase())
        || (country && p.toLowerCase() === country.toLowerCase());
    });
    address = allPartsAreLocations ? undefined : rawAddress;
  }

  // No map position on the page: geocode the most precise place we have.
  if (lat == null || lng == null) {
    const geo = await geocodeListing(
      { address, city, country, title: typeof mapped.title === 'string' ? mapped.title : undefined },
      { structured: geocodeAddressWithRateLimit, freeform: geocodeFreeformWithRateLimit }
    );
    if (geo) {
      lat = lat ?? geo.lat;
      lng = lng ?? geo.lng;
    } else if (location.approxLat !== undefined && location.approxLng !== undefined) {
      // Last resort: the centre of the village / city the listing is in.
      lat = location.approxLat;
      lng = location.approxLng;
    } else {
      cronLogger.info(`[normalizer] no map position for ${source.slug}/${raw.id}`);
    }
  }


  // If the source belongs to a user, attribute imported listings to them.
  // Otherwise fall back to the system "external" seller account.
  let sellerId: Types.ObjectId;
  let createdByName: string;
  let createdByEmail: string;
  let createdAsRole: IProperty['createdAsRole'];

  if (source.userId) {
    const owner = await User.findById(source.userId).select('email name role').lean();
    if (!owner) {
      throw new Error(`Owner user ${source.userId.toString()} not found for source ${source.slug}`);
    }
    sellerId = owner._id as Types.ObjectId;
    createdByName = (owner as { name?: string }).name || source.name || 'External Source';
    createdByEmail = (owner as { email?: string }).email || EXTERNAL_SELLER_EMAIL;
    createdAsRole = (owner as { role?: string }).role === 'agent' ? 'agent' : 'private_seller';
  } else {
    sellerId = await getExternalSellerId();
    createdByName = source.name || 'External Source';
    createdByEmail = EXTERNAL_SELLER_EMAIL;
    createdAsRole = 'external';
  }

  const imageUrls = collectImageUrls(mapped);
  let images: IPropertyImage[] = imageUrls.map((url) => ({ url, tag: 'other' as const }));
  let imageUrl = imageUrls[0] ?? '';

  if (opts.rehostImages && imageUrls.length) {
    const externalContext = {
      sourceSlug: source.slug,
      listingId: raw.id,
    };
    const rehosted: IPropertyImage[] = [];
    for (const url of imageUrls) {
      try {
        const result = await uploadFromUrl(url, externalContext);
        rehosted.push({ url: result.url, publicId: result.publicId, tag: 'other' });
      } catch (err) {
        cronLogger.info(`[normalizer] rehost failed (${url}): ${(err as Error).message}`);
        rehosted.push({ url, tag: 'other' });
      }
    }
    images = rehosted;
    imageUrl = rehosted[0]?.url ?? imageUrl;
  }

  // Anything that wasn't a known IProperty key stays in sourceMetadata
  // so we don't lose source-specific information.
  const sourceMetadata: Record<string, unknown> = {};
  if (parsedPrice?.currency) sourceMetadata.currency = parsedPrice.currency;
  if (imageUrls.length) sourceMetadata.originalImages = imageUrls;
  for (const [k, v] of Object.entries(mapped)) {
    if (!knownPropertyKeys.has(k)) sourceMetadata[k] = v;
  }

  // Fallback extraction. We deliberately scan only title + description (not
  // arbitrary `extras` JSON) because stringifying nested objects creates many
  // numeric noise tokens like view counts, IDs, etc., and the extractors
  // above are tuned for natural-language text.
  const description = (mapped.description as string | undefined) ?? '';
  const title = (mapped.title as string | undefined) ?? '';
  const fullText = [title, description].filter(Boolean).join(' ').replace(/\s+/g, ' ');

  let beds = parseInt0(mapped.beds);
  let baths = parseInt0(mapped.baths);
  let sqft = parseFloatLoose(mapped.sqft);
  let parking = parseInt0(mapped.parking);
  let livingRooms = parseInt0(mapped.livingRooms);

  // Range-validate values that came from the field map too — a fieldMap
  // pointed at the wrong key still produces garbage (e.g. `beds = 2024` from
  // a year field). Drop any out-of-range value rather than persist it.
  if (beds != null && (beds < 1 || beds > 15)) beds = null;
  if (baths != null && (baths < 1 || baths > 10)) baths = null;
  if (sqft != null && (sqft < 10 || sqft > 50_000)) sqft = null;
  if (parking != null && (parking < 1 || parking > 10)) parking = null;
  if (livingRooms != null && (livingRooms < 1 || livingRooms > 5)) livingRooms = null;

  // Try extraction from text only if the fieldMap didn't populate it.
  if (!beds && fullText) beds = extractBedsFromText(fullText);
  if (!baths && fullText) baths = extractBathsFromText(fullText);
  if (!sqft && fullText) sqft = extractSqftFromText(fullText);

  // Parking — explicit phrase only; reject bare digit + "space" (matches anything).
  if (!parking && fullText) {
    const parkMatch = fullText.match(
      /(?<![.\d])(\d{1,2})\s*(?:parking\s+(?:spots?|spaces?|places?)|parking\s+lots?|parkir(?:ali[sš]ta?|no\s+mjesto)|garage[s]?|garaž[ae]|stellpl[aä]tze?)\b/i
    );
    if (parkMatch && parkMatch[1]) {
      const num = parseInt(parkMatch[1], 10);
      if (num >= 1 && num <= 10) parking = num;
    }
  }
  if (!livingRooms && fullText) {
    const roomMatch = fullText.match(
      /(?<![.\d])(\d{1,2})\s*(?:living\s+rooms?|sitting\s+rooms?|dnevn[ai]\s+sob[ae]|wohnzimmer|salon)s?\b/i
    );
    if (roomMatch && roomMatch[1]) {
      const num = parseInt(roomMatch[1], 10);
      if (num >= 1 && num <= 5) livingRooms = num;
    }
  }

  // ── Balconies, terraces, basement ────────────────────────────────────────
  // Kept to the listing's type with everything else in `applyTypeRules`.
  const extraSpaces = readExtraSpaces(mapped, fullText);

  // ── Optional enum fields ─────────────────────────────────────────────────
  const floorNumber = parseInt0(mapped.floor ?? mapped.floorNumber);
  const totalFloors = parseInt0(mapped.totalFloors);

  // Try field map first; fall back to scanning the listing description.
  let furnishing = mapFurnishing(mapped.furnishing);
  if (!furnishing && fullText) furnishing = mapFurnishing(fullText) ?? undefined;

  let heatingType = mapHeatingType(mapped.heatingType);
  // Don't scan free text for heating — too many false positives in descriptions.

  let condition = mapCondition(mapped.condition);
  if (!condition && fullText) condition = mapCondition(fullText) ?? undefined;

  let viewType = mapViewType(mapped.viewType);
  if (!viewType && fullText) viewType = mapViewType(fullText) ?? undefined;

  const energyRating = mapEnergyRating(mapped.energyRating);
  const orientation = mapOrientation(mapped.orientation);

  // Distances — enricher stores in metres; keep as-is.
  const distanceToSea = parseFloatLoose(mapped.distanceToSea);
  const distanceToCenter = parseFloatLoose(mapped.distanceToCenter);
  const distanceToSchool = parseFloatLoose(mapped.distanceToSchool);
  const distanceToHospital = parseFloatLoose(mapped.distanceToHospital);

  // If price is 0 (couldn't extract), mark as negotiable so it shows "Contact for price"
  const finalPrice = parsedPrice?.price ?? 0;
  const property: Partial<IProperty> = {
    sellerId,
    createdByName,
    createdByEmail,
    createdAsRole,
    listingType,
    title: (mapped.title as string | undefined) ?? undefined,
    status: 'active',
    price: finalPrice,
    isNegotiable: finalPrice === 0 ? true : Boolean(mapped.isNegotiable),
    address: address || undefined,
    city: city || undefined,
    country: country || undefined,
    beds: beds ?? 0,
    baths: baths ?? 0,
    livingRooms: livingRooms ?? 0,
    sqft: sqft ?? 0,
    yearBuilt: parseInt0(mapped.yearBuilt) ?? 0,
    parking: parking ?? 0,
    ...extraSpaces,
    ...(floorNumber != null && floorNumber >= 0 && floorNumber <= 100 && { floorNumber }),
    ...(totalFloors != null && totalFloors >= 1 && totalFloors <= 100 && { totalFloors }),
    ...(furnishing && { furnishing }),
    ...(heatingType && { heatingType }),
    ...(condition && { condition }),
    ...(viewType && { viewType }),
    ...(energyRating && { energyRating }),
    ...(orientation && { orientation }),
    ...(distanceToSea != null && distanceToSea > 0 && { distanceToSea }),
    ...(distanceToCenter != null && distanceToCenter > 0 && { distanceToCenter }),
    ...(distanceToSchool != null && distanceToSchool > 0 && { distanceToSchool }),
    ...(distanceToHospital != null && distanceToHospital > 0 && { distanceToHospital }),
    description,
    specialFeatures: Array.isArray(mapped.specialFeatures) ? (mapped.specialFeatures as string[]) : [],
    materials: Array.isArray(mapped.materials) ? (mapped.materials as string[]) : [],
    amenities: categorizeAmenities(amenityNames(mapped.amenities)),
    imageUrl,
    images,
    lat: lat ?? 0,
    lng: lng ?? 0,
    propertyType,
    hasVirtualTour360: typeof mapped.virtualTour360Url === 'string',
    hasGeneratedVideo: false,
    isPromoted: false,
    views: 0,
    saves: 0,
    inquiries: 0,
    lastRenewed: new Date(),
    ...(typeof mapped.propertyId === 'string' && mapped.propertyId ? { propertyId: mapped.propertyId } : {}),
    source: source.slug,
    sourceListingId: raw.id,
    sourceUrl: raw.url,
    sourceFetchedAt: new Date(),
    sourceMetadata,
  };

  return applyTypeRules(property);
};

/**
 * Keep an imported listing to the attributes its type has, as saving does.
 *
 * Imports are written with `$set`, which skips the model's save hooks, so the
 * rules run here: a garage carries no bedrooms or terrace, a plot no
 * balconies. The values were range-checked above; should one still fail the
 * type's check, the listing is imported as it was rather than lost.
 *
 * Also keeps the balcony search flag in step with the count, as saving does.
 */
const applyTypeRules = (property: Partial<IProperty>): Partial<IProperty> => {
  const record = property as Record<string, unknown>;
  const supplied = Object.fromEntries(
    TYPE_ATTRIBUTES.filter((attribute) => attribute in record).map((attribute) => [attribute, record[attribute]]),
  );
  const result = normalizeTypeAttributes(property.propertyType, supplied);
  if (!result.ok) return property;

  const kept: Record<string, unknown> = { ...record };
  for (const attribute of TYPE_ATTRIBUTES) delete kept[attribute];
  Object.assign(kept, result.fields);
  if (Number(result.fields.balconies) > 0) kept.hasBalcony = true;
  return kept as Partial<IProperty>;
};
