import type { Property } from '@/src/shared/types';

/** How alike two homes are: place first, then type, price and size. */
const likeness = (home: Property, other: Property): number => {
  let score = 0;
  if (other.city === home.city) score += 50;
  if (other.country === home.country) score += 20;
  if (other.propertyType === home.propertyType) score += 15;
  if (other.listingType === home.listingType) score += 10;
  if (other.price >= home.price * 0.7 && other.price <= home.price * 1.3) score += 10;
  if (home.beds > 0 && Math.abs(other.beds - home.beds) <= 1) score += 5;
  return score;
};

/** The active listings most like `home`, best first. */
export const mostSimilar = (home: Property, listings: readonly Property[], max: number): Property[] =>
  listings
    .filter((p) => p.id !== home.id && p.status === 'active')
    .map((property) => ({ property, score: likeness(home, property) }))
    .filter(({ score }) => score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(({ property }) => property);

/** The other active listings among `listings`. */
export const otherActive = (homeId: string, listings: readonly Property[], max: number): Property[] =>
  listings.filter((p) => p.id !== homeId && p.status === 'active').slice(0, max);
