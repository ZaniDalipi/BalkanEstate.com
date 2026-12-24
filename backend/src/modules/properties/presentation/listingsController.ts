import type { Request, Response } from 'express';
import { trackUserActivity } from '../../../services/userActivity';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { listListings } from '../application/listListings';
import { askedOf } from './listingQuery';

const numberOf = (raw: unknown): number | undefined => (raw ? Number(raw) : undefined);
const textOf = (raw: unknown): string | undefined => (typeof raw === 'string' ? raw : undefined);

/** Remembered for the recommendations sent to pro buyers. */
function rememberSearch(user: Request['user'], asked: Record<string, unknown>): void {
  if (!user) return;
  const { _id, id } = user as { _id?: unknown; id?: unknown };
  trackUserActivity(String(_id ?? id), {
    city: textOf(asked.city),
    country: textOf(asked.country),
    propertyType: textOf(asked.propertyType),
    minPrice: numberOf(asked.minPrice),
    maxPrice: numberOf(asked.maxPrice),
    minBeds: numberOf(asked.beds),
  });
}

/** GET /api/properties — public. The filters are those of `listingQuery`. */
export const getProperties = async (req: Request, res: Response): Promise<void> => {
  try {
    const asked = askedOf(req);
    const answer = await listListings(asked);
    rememberSearch(req.user, asked);
    res.json(answer);
  } catch (error) {
    propertyLogger.error('Get properties error:', error);
    res.status(500).json({ message: 'Error fetching properties' });
  }
};
