import { coordinatePairOf } from './joinedValues';
import { fieldForFeedKey } from './labelMap';

const PHOTO_URL_RE = /^\s*https?:\/\/\S+\.(?:jpe?g|png|webp|avif)(?:\?\S*)?(?:\s*[|,;\s]\s*https?:\/\/\S+)*\s*$/i;

/** Walk a nested object and return all leaf paths (with values) up to a depth limit. */
const flattenSamplePaths = (
  obj: unknown,
  path = '',
  depth = 0,
  out: Array<{ path: string; key: string; value: unknown }> = []
): Array<{ path: string; key: string; value: unknown }> => {
  if (depth > 3 || obj == null) return out;
  if (typeof obj !== 'object') return out;
  if (Array.isArray(obj)) {
    if (obj.length > 0 && typeof obj[0] === 'object') {
      flattenSamplePaths(obj[0], `${path}[0]`, depth + 1, out);
    }
    return out;
  }
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    const childPath = path ? `${path}.${key}` : key;
    // An XML list arrives as its wrapper with one repeated child —
    // <amenities><amenity>…</amenity></amenities> → { amenity: [...] } — so
    // the wrapper is a field in its own right.
    const isXmlList = val != null && typeof val === 'object' && !Array.isArray(val)
      && Object.keys(val).length === 1 && Array.isArray(Object.values(val)[0]);
    if (val != null && (typeof val !== 'object' || Array.isArray(val) || isXmlList)) {
      out.push({ path: childPath, key, value: val });
    }
    if (val !== null && typeof val === 'object') {
      flattenSamplePaths(val, childPath, depth + 1, out);
    }
  }
  return out;
};

/** Build a fieldMap by inspecting the keys of a sample JSON object. */
export const buildJsonFieldMap = (sample: Record<string, unknown>): Record<string, string> => {
  const map: Record<string, string> = {};
  const keyHints: Array<[RegExp, string]> = [
    // Core fields
    [/^(title|name|naslov|naziv|listing_title|property_title)$/i, 'title'],
    [/^(description|desc|opis|content|listing_description|property_description|summary)$/i, 'description'],
    [/^(price|cijena|cena|preis|prix|precio|asking_price|listing_price)$/i, 'price'],

    // Images (multiple patterns — higher priority)
    [/^(images|photos|pictures|photos_array|image_array|gallery)$/i, 'images'],
    [/^(image|img|photo|foto|thumbnail|slika|main_image|primary_image|featured_image)$/i, 'imageUrl'],
    [/^(image_url|photo_url|image_link|thumbnail_url|imagefeatured|featured_image_url)$/i, 'imageUrl'],
    // WordPress exports: every photo of the post in one field, joined by |.
    [/^(imageurls?|image_urls|images_urls?|gallery_urls?|photo_urls|galleryimages)$/i, 'images'],

    // Location
    [/^(city|grad|stadt|ville|ciudad)$/i, 'city'],
    [/^(address|adresa|adresse|street|ulica|ulice)$/i, 'address'],
    [/^(country|zemlja|drzava|pays|nation)$/i, 'country'],
    [/^(lat|latitude|coords_lat)$/i, 'lat'],
    [/^(lng|lon|longitude|coords_lng|coords_lon)$/i, 'lng'],

    // Specs
    [/^(beds|bedrooms|sobe|zimmer|num_bedrooms|bedroom_count)$/i, 'beds'],
    [/^(baths|bathrooms|kupatila|num_bathrooms|bathroom_count)$/i, 'baths'],
    [/^(sqft|area|povrsina|size|flaeche|square_feet|square_meters|living_area|floor_area)$/i, 'sqft'],
    [/^(rooms|living_rooms|salon|num_rooms)$/i, 'livingRooms'],
    [/^(year_built|year_constructed|godinu_izgradnje|baujahr)$/i, 'yearBuilt'],
    [/^(parking|parking_spaces|garaza|garagen)$/i, 'parking'],
    [/^(balconies|balcony|balkon|balkoni|num_balconies)$/i, 'balconies'],
    [/^(balcony_area|balcony_size|povrsina_balkona)$/i, 'balconyArea'],
    [/^(terraces|terrace|terasa|terase|num_terraces)$/i, 'terraces'],
    [/^(terrace_area|terrace_size|povrsina_terase)$/i, 'terraceArea'],
    [/^(basement|basement_rooms|cellar|podrum|keller)$/i, 'basementRooms'],
    [/^(basement_area|basement_size|cellar_area|povrsina_podruma)$/i, 'basementArea'],
    [/^(parking_area|garage_area|garage_size|povrsina_garaze)$/i, 'parkingArea'],
    [/^(floor|floor_number|sprat|etaj)$/i, 'floorNumber'],
    [/^(total_floors|num_floors|ukupno_spratova|stockwerke)$/i, 'totalFloors'],

    // Property details
    [/^(property_type|@?type|kategorija|kategorie|propertytype)$/i, 'propertyType'],
    [/^(listing_type|transaction_type|tip_oglasa)$/i, 'listingType'],
    [/^(amenities|features|amenityfeature|specijalne_karakteristike|ausstattung|facility|property_?features)$/i, 'amenities'],
    [/^(furnishing|furnish|namesten|moebel|furnished_status)$/i, 'furnishing'],
    [/^(heating|heating_type|grijanje|heizung)$/i, 'heatingType'],
    [/^(condition|stanje|zustand|quality)$/i, 'condition'],
    [/^(view|views|pogled|aussicht|view_type)$/i, 'viewType'],

    // Links
    [/^(url|link|permalink|href|listing_url|property_url|source_url)$/i, 'sourceUrl'],
    [/^(virtual_tour|tour_url|3d_tour|video_url|video)$/i, 'virtualTour360Url'],

    // Identifiers
    [/^(id|_id|uid|identifier|listing_id|property_id)$/i, 'id'],
  ];

  // Walk top-level keys first (so they win over nested ones), then nested.
  const paths = flattenSamplePaths(sample);
  // Sort: shallower paths first so top-level keys are preferred over nested.
  paths.sort((a, b) => a.path.split('.').length - b.path.split('.').length);

  for (const { path, key } of paths) {
    for (const [re, prop] of keyHints) {
      // First (shallowest) match wins: `name` beats `amenityFeature[0].name`.
      if (re.test(key) && !(prop in map)) {
        map[prop] = path;
        break;
      }
    }
  }
  // Second pass: anything the hints missed, recognised by the multilingual
  // attribute dictionary (kupatila, broj_soba, bathroomsCount, surface_area.built…).
  for (const { path, key, value } of paths) {
    if (Object.values(map).includes(path) || value == null || typeof value === 'object') continue;
    const parent = path.split('.').slice(-2, -1)[0]?.replace(/\[\d+\]$/, '');
    const field = (parent && fieldForFeedKey(`${parent}_${key}`)) || fieldForFeedKey(key);
    // A "location" holding "45.66,18.77,12" is a map position: the record pass reads it as lat/lng.
    if ((field === 'city' || field === 'address') && typeof value === 'string' && coordinatePairOf(value)) continue;
    if (field && field !== 'propertyId' && !(field in map)) map[field] = path;
  }
  // No photo field by name: the field whose value is photo URLs.
  if (!map.images && !map.imageUrl) {
    const photos = paths.find(({ value }) => typeof value === 'string' && PHOTO_URL_RE.test(value));
    if (photos) map.images = photos.path;
  }
  return map;
};
