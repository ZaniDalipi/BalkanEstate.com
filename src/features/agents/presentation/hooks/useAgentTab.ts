import { useCallback } from 'react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';

export const AGENT_TABS = ['overview', 'listings', 'reviews'] as const;
export type AgentTab = (typeof AGENT_TABS)[number];

/** The open tab of an agent's profile, held by the link: Back from a property returns to the listings, not the overview. */
export function useAgentTab() {
  const [activeTab, setTab] = useQueryState('tab', parseAsStringLiteral(AGENT_TABS).withDefault('overview').withOptions({ history: 'replace' }));
  const setActiveTab = useCallback((tab: AgentTab) => void setTab(tab), [setTab]);
  return { activeTab, setActiveTab };
}
