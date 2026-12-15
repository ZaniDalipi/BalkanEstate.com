import type { Property } from '@/src/shared/types';

/** Up to six of the agent's other active listings, for the long-press preview. */
export function otherAgentListings(all: Property[] | undefined, property: Property): Property[] {
  if (property.seller?.type !== 'agent') return [];
  return (all || []).filter(p => p.id !== property.id && p.status === 'active' && p.sellerId === property.sellerId).slice(0, 6);
}
