import { attachAgencyLogos } from '../../../services/propertyListing/propertyListQuery';
import { nextOpenHouseByProperty } from '../../../services/openHouse/openHouseService';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { sanitizeProperty } from '../../../utils/responseSanitizer';

/**
 * Lean listings as the public cards show them: agency logo and next open
 * house added, the seller's email, phone and licence taken out.
 */
export async function toListingCards(listings: any[]): Promise<any[]> {
  await attachAgencyLogos(listings);
  const nextOpenHouses = await nextOpenHouseByProperty(listings.map((p) => String(p._id)))
    .catch((err) => {
      propertyLogger.error('Failed to load open houses for results:', err);
      return new Map<string, { startsAt: string; endsAt: string }>();
    });
  return listings.map((p) => {
    const clean = sanitizeProperty(p, 'list');
    const nextOpenHouse = nextOpenHouses.get(String(p._id));
    return nextOpenHouse ? { ...clean, nextOpenHouse } : clean;
  });
}
