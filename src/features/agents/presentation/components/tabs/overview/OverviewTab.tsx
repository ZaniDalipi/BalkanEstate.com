import React from 'react';
import type { Agent, Property } from '@/src/shared/types/models';
import { AchievementsSection, type Achievement } from '@/src/features/achievements';
import type { Credential } from '@/src/features/credentials';
import type { AgentStats, MarketInsights } from '../../../../domain/agentProfile';
import AboutSection from './AboutSection';
import ContactInfoCard from './ContactInfoCard';
import PerformanceStats from './PerformanceStats';
import CredentialsBlock from './CredentialsBlock';
import PropertyOverview from './PropertyOverview';
import PropertiesMap from './PropertiesMap';
import ServiceAreaSection from './ServiceAreaSection';
import ExpertiseGrid from './ExpertiseGrid';
import LanguagesList from './LanguagesList';

interface Props {
  agent: Agent;
  stats: AgentStats;
  marketInsights: MarketInsights;
  firstName: string;
  isAgencyAgent: string | false | undefined;
  activeListings: Property[];
  soldProperties: Property[];
  rentedProperties: Property[];
  allAgentProperties: Property[];
  agentPosition: [number, number] | null;
  mapCardOpen: boolean;
  setMapCardOpen: (open: boolean) => void;
  agentAchievements: Achievement[];
  agentCredentials: Credential[];
  onRequestMarketReport: () => void;
  onViewProperty: (propertyId: string) => void;
}

/** Everything about the agent: bio, contact, awards, figures, credentials, listings map, area, expertise, languages. */
const OverviewTab: React.FC<Props> = (p) => (
  <div className="space-y-5 sm:space-y-6 lg:space-y-8">
    <AboutSection agent={p.agent} firstName={p.firstName} yearsExperience={p.stats.yearsExperience} isAgencyAgent={p.isAgencyAgent} />
    <ContactInfoCard agent={p.agent} />
    {p.agentAchievements.length > 0 && (
      <div className="mt-6 sm:mt-8">
        <AchievementsSection achievements={p.agentAchievements} isOwner={false} entityType="agent" />
      </div>
    )}
    <PerformanceStats stats={p.stats} activeCount={p.activeListings.length} />
    <CredentialsBlock agent={p.agent} credentials={p.agentCredentials} />
    <PropertyOverview agent={p.agent} insights={p.marketInsights} onRequestMarketReport={p.onRequestMarketReport} />
    <PropertiesMap
      agent={p.agent}
      properties={p.allAgentProperties}
      activeCount={p.activeListings.length}
      soldCount={p.soldProperties.length}
      rentedCount={p.rentedProperties.length}
      onViewProperty={p.onViewProperty}
    />
    <ServiceAreaSection agent={p.agent} position={p.agentPosition} mapCardOpen={p.mapCardOpen} setMapCardOpen={p.setMapCardOpen} />
    <ExpertiseGrid specializations={p.agent.specializations} />
    <LanguagesList languages={p.agent.languages} />
  </div>
);

export default OverviewTab;
