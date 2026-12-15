import type { Property } from '@/src/shared/types';
import type { CardFlags } from '../../../domain/cardFlags';

/**
 * The card's ring and shadow by promotion tier. Elevation comes from the shadow-card /
 * shadow-card-raised pair (see @theme in src/index.css), so every variant rises by the
 * same amount; only the tint and ring differ.
 */
export function cardTone(flags: CardFlags, propertyType: Property['propertyType']): string {
  if (flags.isSold || flags.isRented) return 'border-neutral-300 opacity-80 shadow-card hover:shadow-card-raised-sm';
  if (flags.isActivelyPromoted) {
    if (flags.promotionTier === 'premium') return 'ring-2 ring-amber-400 border-amber-200 shadow-card hover:shadow-card-raised';
    if (flags.promotionTier === 'highlight') return 'ring-2 ring-sky-400 border-sky-200 shadow-card hover:shadow-card-raised';
    if (flags.promotionTier === 'featured') return 'ring-2 ring-violet-500 border-violet-200 shadow-card hover:shadow-card-raised';
    return 'ring-1 ring-gray-400 border-gray-200 shadow-card hover:shadow-card-raised';
  }
  if (propertyType === 'luxury-villa') {
    return 'ring-1 ring-[#FFA500]/50 border-[#FFA500]/25 shadow-card-gold hover:ring-[#FFA500]/70 hover:shadow-card-gold-raised';
  }
  return 'border-neutral-200 shadow-card hover:border-primary/30 hover:shadow-card-raised';
}
