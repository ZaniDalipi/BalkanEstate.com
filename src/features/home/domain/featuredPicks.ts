import type { Property } from '@/src/shared/types';

/** Points per promotion tier: the tier decides the order first. */
const TIER_SCORE: Record<string, number> = {
  premium: 100,
  highlight: 80,
  featured: 60,
  standard: 0,
};

/** How strongly a listing is featured: its promotion tier, the urgent badge, then its photos. */
export function featuredScore(p: Property): number {
  let score = 0;
  if (p.isPromoted && p.promotionTier) score += TIER_SCORE[p.promotionTier] || 0;
  if (p.hasUrgentBadge) score += 10;
  const imgCount = p.images?.length || 0;
  if (imgCount >= 5) score += 30;
  else if (imgCount >= 3) score += 20;
  else if (imgCount >= 1) score += 10;
  return score;
}

/** The home page's featured listings: the active ones, best featured first, at most `count`. */
export function pickFeaturedProperties(properties: readonly Property[], count = 6): Property[] {
  return properties
    .filter((p) => p.status === 'active')
    .map((property) => ({ property, score: featuredScore(property) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((s) => s.property);
}
