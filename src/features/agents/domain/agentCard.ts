import type { Agent } from '@/src/shared/types/models';

/** The name an agent without an agency carries. */
export const INDEPENDENT_AGENCY = 'Independent Agent';

/** Whether the agent belongs to an agency (not "Independent Agent"). */
export const isAgencyMember = (agent: Pick<Agent, 'agencyName'>) =>
  !!agent.agencyName && agent.agencyName !== INDEPENDENT_AGENCY;

/** The range the card quotes: half to 1.8 times the agent's average sale; none without sales. */
export const agentPriceRange = (agent: Pick<Agent, 'totalSalesValue' | 'propertiesSold'>): { min: number; max: number } | null => {
  if (!agent.totalSalesValue || !(agent.propertiesSold > 0)) return null;
  const avgPrice = agent.totalSalesValue / agent.propertiesSold;
  return { min: avgPrice * 0.5, max: avgPrice * 1.8 };
};

/** Where the agent works: their address, else city and country, else a service area or the office. */
export const agentLocation = (agent: Pick<Agent, 'address' | 'city' | 'country' | 'serviceAreas' | 'officeAddress'>) =>
  agent.address || [agent.city, agent.country].filter(Boolean).join(', ') || agent.serviceAreas?.[0] || agent.officeAddress;

/** The photo's alt text: "Name - Real Estate Agent in City, Country". */
export const agentPhotoAlt = (agent: Pick<Agent, 'name' | 'city' | 'country'>) =>
  `${agent.name} - Real Estate Agent${agent.city ? ` in ${agent.city}` : ''}${agent.country ? `, ${agent.country}` : ''}`;
