import { useQuery } from '@tanstack/react-query';
import { getPropertiesBySellerId, useLoadedListings, useLoadingListings, useRealtimeProperties } from '@/src/features/properties';
import type { Agent } from '@/src/shared/types/models';
import { agentKeys } from '../../../data/agentKeys';
import { mergeAgentProperties } from '../../../domain/agentProfile';

/**
 * The agent's active, sold and rented listings, loaded for them and merged with
 * any already on the page; reloaded when a listing is created, changed or deleted.
 */
export function useAgentListings(agent: Agent) {
  const loaded = useLoadedListings();
  const isLoadingLoaded = useLoadingListings();
  const sellerId = String(agent.userId || agent.id || '');
  const listings = useQuery({
    queryKey: agentKeys.listings(sellerId),
    queryFn: () => getPropertiesBySellerId(sellerId),
    enabled: !!sellerId,
    placeholderData: undefined,
  });
  const reload = () => { void listings.refetch(); };
  useRealtimeProperties({ onPropertyCreated: reload, onPropertyUpdated: reload, onPropertyDeleted: reload });

  const allAgentProperties = mergeAgentProperties(listings.data ?? [], loaded, agent);
  return {
    allAgentProperties,
    activeListings: allAgentProperties.filter(p => p.status === 'active'),
    soldProperties: allAgentProperties.filter(p => p.status === 'sold'),
    rentedProperties: allAgentProperties.filter(p => p.status === 'rented'),
    loadingProperties: listings.isPending && !!sellerId,
    isLoadingProperties: isLoadingLoaded,
  };
}
