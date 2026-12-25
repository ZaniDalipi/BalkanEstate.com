/**
 * Which listings the map puts first, and how promoted listings take turns:
 * the tier scores and colours, the urgent bonus, the hourly rotation within a
 * tier, and the agent's line shown with each promoted listing.
 */
import type { Property } from '@/src/shared/types/models';

// Promotion tier priority scores (higher = more priority)
export const PROMOTION_TIER_SCORES = {
  premium: 100,
  highlight: 70,
  featured: 40,
  standard: 10,
} as const;

// Urgent badge bonus score
export const URGENT_BONUS = 5;

// Colors for each tier - Premium = Gold (1st), Highlight = Light Blue (2nd), Featured = Dark Purple (3rd)
export const PROMOTION_TIER_COLORS = {
  premium: '#FFB800',   // Rich Gold for Premium Premiere (TOP tier)
  highlight: '#0EA5E9', // Light Blue/Sky for Highlight (2nd tier)
  featured: '#7C3AED',  // Dark Purple/Violet for Featured (3rd tier)
  standard: '#6B7280',  // Gray for Standard
} as const;

// Agent recommendation messages by tier
export const AGENT_RECOMMENDATIONS = {
  premium: [
    "This premium property is our top pick for you!",
    "Exclusive listing! Don't miss this premium opportunity.",
    "Our most recommended property in this area.",
    "Premium choice with exceptional value!",
  ],
  highlight: [
    "Highlighted for quick sale - worth a look!",
    "Popular choice! This property is getting lots of attention.",
    "Seller motivated - highlighted for visibility!",
    "Great opportunity - check this highlighted listing!",
  ],
  featured: [
    "Featured listing with special amenities.",
    "This property stands out in the neighborhood.",
    "Worth considering - featured by the owner.",
    "Take a closer look at this featured home!",
  ],
} as const;

/** The tiers that are shown as promoted. */
export type PromotedTier = keyof typeof AGENT_RECOMMENDATIONS;

export interface HighlightedProperty extends Property {
  priorityScore: number;
  rotationSlot: number;
  isCurrentlyFeatured: boolean;
  agentRecommendation?: string;
}

/** A 32-bit string hash, so a listing keeps its place and its line. */
const hashOf = (text: string): number => {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash;
};

/**
 * A deterministic rotation slot from the listing id and the hour, so listings
 * of the same tier take turns. Premium turns every 2 hours, highlight every
 * hour, featured every half hour.
 */
export const rotationSlot = (propertyId: string | undefined, hour: number, tier: string): number => {
  if (!propertyId) return 0;
  const rotationFactor = tier === 'premium' ? Math.floor(hour / 2) :
                         tier === 'highlight' ? hour :
                         hour * 2;
  return (Math.abs(hashOf(propertyId)) + rotationFactor) % 1000;
};

/** A promotion counts while the listing is promoted and its end date is still ahead. */
export const isPromotionActive = (property: Property, now: number = Date.now()): boolean => {
  if (!property.isPromoted) return false;
  if (!property.promotionEndDate) return false;
  return property.promotionEndDate > now;
};

/** The agent's line for a promoted listing: one of its tier's, always the same for the same id. */
export const recommendationFor = (tier: PromotedTier, seed: string | undefined): string | undefined => {
  const messages = AGENT_RECOMMENDATIONS[tier];
  if (!messages || !seed) return undefined;
  return messages[Math.abs(hashOf(seed)) % messages.length];
};

/** The tier score of an active promotion plus the urgent bonus; the standard score otherwise. */
export const priorityScore = (property: Property): number => {
  if (!isPromotionActive(property)) {
    return PROMOTION_TIER_SCORES.standard;
  }
  const tierScore = PROMOTION_TIER_SCORES[property.promotionTier || 'standard'] || PROMOTION_TIER_SCORES.standard;
  const urgentBonus = property.hasUrgentBadge ? URGENT_BONUS : 0;
  return tierScore + urgentBonus;
};

/**
 * The listings with their score, rotation slot and agent's line, sorted by
 * score, then by rotation slot within a promoted tier, then newest renewed
 * (or created) first.
 */
export function rankByPromotion(properties: Property[], hour: number): HighlightedProperty[] {
  const processed = properties.map((property): HighlightedProperty => {
    const isPromoted = isPromotionActive(property);
    const score = priorityScore(property);
    const tier = isPromoted ? (property.promotionTier || 'standard') : 'standard';
    const isCurrentlyFeatured = isPromoted && tier !== 'standard';
    return {
      ...property,
      priorityScore: score,
      rotationSlot: rotationSlot(property.id, hour, tier),
      isCurrentlyFeatured,
      agentRecommendation: isCurrentlyFeatured ? recommendationFor(tier as PromotedTier, property.id) : undefined,
    };
  });

  return processed.sort((a, b) => {
    if (a.priorityScore !== b.priorityScore) {
      return b.priorityScore - a.priorityScore;
    }
    // Same tier - use rotation slot for fair distribution
    if (a.priorityScore > PROMOTION_TIER_SCORES.standard) {
      return a.rotationSlot - b.rotationSlot;
    }
    // For standard properties, maintain lastRenewed order
    const aRenewed = a.lastRenewed || a.createdAt || 0;
    const bRenewed = b.lastRenewed || b.createdAt || 0;
    return bRenewed - aRenewed;
  });
}
