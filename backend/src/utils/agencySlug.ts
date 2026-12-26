import { foldPlaceName } from '../modules/valuation/domain/placeNames';

/**
 * An agency's address on the site: "{country}/{name}", e.g.
 * "north-macedonia/balkan-estate-ai". It is made once and then kept, so links
 * people have shared go on working after the agency changes its name.
 */

/** One part of the address: latin letters and digits, whatever script the name is in. */
const segment = (text: string | undefined | null): string => foldPlaceName(text ?? '').replace(/ /g, '-');

/** The address an agency would like, before looking at who has it already. */
export const agencySlugBase = ({ name, country }: { name?: string; country?: string }): string =>
  [segment(country), segment(name) || 'agency'].filter(Boolean).join('/');

/**
 * Whether an address leads anywhere. Names written in Cyrillic or Greek used
 * to lose every letter, which left "north-macedonia/" with no name in it.
 */
export const isWholeAgencySlug = (slug: string | undefined | null): slug is string =>
  !!slug && slug.split(/[,/]/).every(Boolean);

/** The address itself, or with -2, -3, … after it when another agency has that one. */
export async function freeAgencySlug(base: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  let slug = base;
  // eslint-disable-next-line no-await-in-loop
  for (let n = 2; await isTaken(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}

interface AgencyLookup { exists(filter: Record<string, unknown>): PromiseLike<unknown> }

/** A free address for this agency; its own present one does not count as taken. */
export const newAgencySlug = (agencies: AgencyLookup, agency: { _id: unknown; name?: string; country?: string }): Promise<string> =>
  freeAgencySlug(agencySlugBase(agency), async (slug) => !!(await agencies.exists({ slug, _id: { $ne: agency._id } })));
