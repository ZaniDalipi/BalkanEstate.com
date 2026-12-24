
/**
 * Validates and normalises a destination payload.
 *
 * Coordinates are the reason this exists: they drive a map fly-to on the
 * public site, so a typo must be rejected here rather than sending a visitor
 * to the middle of the ocean.
 *
 * `base` is the existing document on an update. A PATCH is allowed to send
 * only the fields it means to change — the photo-upload flow saves just
 * `imageUrl`/`imagePublicId` — so anything omitted from `body` falls back to
 * `base` before validation runs, instead of validation seeing an empty name
 * on a partial payload and rejecting the whole request.
 */
export function parseDestinationBody(
  body: any,
  base?: Record<string, unknown> | null
): { error?: string; value?: Record<string, unknown> } {
  const pick = (key: string) => (body?.[key] !== undefined ? body[key] : base?.[key]);

  const name = String(pick('name') ?? '').trim();
  const query = String(pick('query') ?? '').trim();
  const country = String(pick('country') ?? '').trim();
  if (!name) return { error: 'Name is required' };
  if (!query) return { error: 'Search term is required' };
  if (!country) return { error: 'Country is required' };
  if (name.length > 80 || query.length > 80 || country.length > 60) {
    return { error: 'Name, search term and country must be shorter' };
  }

  const lat = Number(pick('lat'));
  const lng = Number(pick('lng'));
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) return { error: 'Latitude must be between -90 and 90' };
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) return { error: 'Longitude must be between -180 and 180' };

  const zoomRaw = pick('zoom');
  const zoom = zoomRaw === undefined || zoomRaw === null || zoomRaw === '' ? 12 : Number(zoomRaw);
  if (!Number.isFinite(zoom) || zoom < 1 || zoom > 20) return { error: 'Zoom must be between 1 and 20' };

  const orderRaw = pick('displayOrder');
  const displayOrder = orderRaw === undefined || orderRaw === null || orderRaw === '' ? 0 : Number(orderRaw);
  if (!Number.isFinite(displayOrder)) return { error: 'Display order must be a number' };

  const imageUrl = pick('imageUrl');
  const imagePublicId = pick('imagePublicId');
  const imageCity = pick('imageCity');
  const imageCountry = pick('imageCountry');
  const isActive = pick('isActive');

  // The credit belongs to the photograph, so it is read from wherever the
  // photo is being read from. Letting it fall back to the stored value
  // independently would attribute a newly uploaded picture to whoever took the
  // one it replaced — the exact mistake the credit exists to prevent. Empty
  // rather than undefined so that clearing actually reaches the document;
  // Mongoose drops undefined from an update.
  const creditSource: Record<string, unknown> =
    body?.imageUrl !== undefined ? (body ?? {}) : (base ?? {});
  const imageCredit = String(creditSource.imageCredit ?? '').trim();
  const imageCreditUrl = String(creditSource.imageCreditUrl ?? '').trim();

  return {
    value: {
      name, query, country, lat, lng, zoom, displayOrder,
      imageUrl: imageUrl ? String(imageUrl).trim() : undefined,
      imagePublicId: imagePublicId ? String(imagePublicId).trim() : undefined,
      imageCredit,
      imageCreditUrl,
      imageCity: imageCity ? String(imageCity).trim() : undefined,
      imageCountry: imageCountry ? String(imageCountry).trim() : undefined,
      isActive: isActive === undefined ? true : Boolean(isActive),
    },
  };
}
