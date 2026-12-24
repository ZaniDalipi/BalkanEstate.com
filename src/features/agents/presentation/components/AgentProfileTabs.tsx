import React from 'react';
import type { Agent, Property } from '@/src/shared/types/models';
import type { Achievement } from '@/src/features/achievements';
import type { Credential } from '@/src/features/credentials';
import type { AgentStats, MarketInsights } from '../../domain/agentProfile';
import ProfileTabBar, { type ProfileTab } from './tabs/ProfileTabBar';
import OverviewTab from './tabs/overview/OverviewTab';
import ListingsTab from './tabs/listings/ListingsTab';
import ReviewsTab from './tabs/reviews/ReviewsTab';

interface AgentProfileTabsProps {
    agent: Agent;
    stats: AgentStats;
    marketInsights: MarketInsights;
    activeTab: ProfileTab;
    setActiveTab: (tab: ProfileTab) => void;
    activeListings: Property[];
    soldProperties: Property[];
    rentedProperties: Property[];
    allAgentProperties: Property[];
    loadingProperties: boolean;
    hasValidCoordinates: boolean;
    mapCardOpen: boolean;
    setMapCardOpen: (open: boolean) => void;
    isAgencyAgent: string | false | undefined;
    firstName: string;
    isOwner: boolean | null | undefined;
    canWriteReview: boolean | null | undefined;
    showReviewForm: boolean;
    setShowReviewForm: (show: boolean) => void;
    agentAchievements: Achievement[];
    agentCredentials: Credential[];
    onContactAgent: () => void;
    onSearchAllProperties: () => void;
    onRequestMarketReport: () => void;
    onViewProperty: (propertyId: string) => void;
}

/** The profile's tab bar and the open tab: overview, listings or reviews. */
const AgentProfileTabs: React.FC<AgentProfileTabsProps> = (p) => {
    // The agent's pin on the map: only when the coordinates are valid.
    const agentPosition: [number, number] | null =
        p.hasValidCoordinates && p.agent.lat != null && p.agent.lng != null ? [p.agent.lat, p.agent.lng] : null;
    return (
        <div className="bg-white rounded-lg sm:rounded-xl lg:rounded-2xl shadow-sm border border-gray-200 mb-4 sm:mb-6 lg:mb-8 overflow-hidden sticky top-0 md:top-16 z-30">
            <ProfileTabBar activeTab={p.activeTab} setActiveTab={p.setActiveTab} listingCount={p.activeListings.length} reviewCount={p.stats.reviews} />
            <div className="p-4 sm:p-6 lg:p-8">
                {p.activeTab === 'overview' && (
                    <OverviewTab
                        agent={p.agent}
                        stats={p.stats}
                        marketInsights={p.marketInsights}
                        firstName={p.firstName}
                        isAgencyAgent={p.isAgencyAgent}
                        activeListings={p.activeListings}
                        soldProperties={p.soldProperties}
                        rentedProperties={p.rentedProperties}
                        allAgentProperties={p.allAgentProperties}
                        agentPosition={agentPosition}
                        mapCardOpen={p.mapCardOpen}
                        setMapCardOpen={p.setMapCardOpen}
                        agentAchievements={p.agentAchievements}
                        agentCredentials={p.agentCredentials}
                        onRequestMarketReport={p.onRequestMarketReport}
                        onViewProperty={p.onViewProperty}
                    />
                )}
                {p.activeTab === 'listings' && (
                    <ListingsTab
                        firstName={p.firstName}
                        activeListings={p.activeListings}
                        soldProperties={p.soldProperties}
                        rentedProperties={p.rentedProperties}
                        loading={p.loadingProperties}
                        onSearchAllProperties={p.onSearchAllProperties}
                    />
                )}
                {p.activeTab === 'reviews' && (
                    <ReviewsTab
                        agent={p.agent}
                        reviewCount={p.stats.reviews}
                        firstName={p.firstName}
                        canWriteReview={!!p.canWriteReview}
                        showReviewForm={p.showReviewForm}
                        setShowReviewForm={p.setShowReviewForm}
                        activeListings={p.activeListings}
                        onContactAgent={p.onContactAgent}
                    />
                )}
            </div>
        </div>
    );
};

export default AgentProfileTabs;
