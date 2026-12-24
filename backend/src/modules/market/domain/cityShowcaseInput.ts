
/**
 * Validates and normalises a city-showcase payload.
 *
 * `base` is the existing document on an update. A PATCH may send only the
 * fields it means to change — the photo flow saves just `imageUrl` and
 * `imagePublicId`, the reorder flow just `displayOrder` — so anything omitted
 * falls back to `base` before validation runs. Without that, a partial payload
 * would be judged against an empty city name and rejected outright.
 */
export function parseCityShowcaseBody(
  body: any,
  base?: Record<string, unknown> | null
): { error?: string; value?: Record<string, unknown> } {
  const pick = (key: string) => (body?.[key] !== undefined ? body[key] : base?.[key]);

  const city = String(pick('city') ?? '').trim();
  const country = String(pick('country') ?? '').trim();
  const searchQuery = String(pick('searchQuery') ?? '').trim();

  if (city.length < 2 || city.length > 80) return { error: 'City must be between 2 and 80 characters' };
  if (country.length < 2 || country.length > 60) return { error: 'Country must be between 2 and 60 characters' };
  if (searchQuery.length < 2 || searchQuery.length > 80) {
    return { error: 'Search term must be between 2 and 80 characters' };
  }

  // A panel is a full-bleed photo with a label on it. Without an image there
  // is nothing to render, and the gallery has no stand-in to borrow, so this
  // is rejected here rather than reaching the home page as an empty panel.
  const imageUrl = String(pick('imageUrl') ?? '').trim();
  if (!imageUrl) return { error: 'A photo is required' };
  if (!/^https:\/\//i.test(imageUrl)) return { error: 'Photo URL must be https' };
  if (imageUrl.length > 2048) return { error: 'Photo URL is too long' };

  const orderRaw = pick('displayOrder');
  const displayOrder = orderRaw === undefined || orderRaw === null || orderRaw === '' ? 0 : Number(orderRaw);
  if (!Number.isFinite(displayOrder)) return { error: 'Display order must be a number' };

  const imagePublicId = pick('imagePublicId');
  const isActive = pick('isActive');

  const imageCreditRaw = pick('imageCredit');
  const imageCredit = imageCreditRaw ? String(imageCreditRaw).trim() : '';
  if (imageCredit.length > 200) return { error: 'Photo credit is too long' };

  return {
    value: {
      city,
      country,
      searchQuery,
      imageUrl,
      imagePublicId: imagePublicId ? String(imagePublicId).trim() : undefined,
      imageCredit: imageCredit || undefined,
      displayOrder,
      isActive: isActive === undefined ? true : Boolean(isActive),
    },
  };
}
