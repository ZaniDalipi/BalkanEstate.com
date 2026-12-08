type PhotoLike = string | { url?: string | null } | null | undefined;

/** The photos a card can page through: the cover first, then the rest, no repeats, no blanks. */
export const cardPhotos = (cover: string | undefined, images: readonly PhotoLike[] | undefined, max = 8): string[] => {
  const urls = [cover, ...(images ?? []).map((img) => (typeof img === 'string' ? img : img?.url ?? undefined))];
  const seen = new Set<string>();
  for (const url of urls) if (url && !seen.has(url)) seen.add(url);
  return [...seen].slice(0, max);
};

/** The next photo index, wrapping around both ends. */
export const stepPhoto = (current: number, delta: number, count: number): number =>
  count <= 0 ? 0 : (((current + delta) % count) + count) % count;
