import React from 'react';
import type { Agent, Agency, Property } from '@/src/shared/types/models';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { AgentStats } from '../../domain/agentProfile';
import AgencyNavBar from './header/AgencyNavBar';
import IndependentNavBar from './header/IndependentNavBar';
import HeroAvatar from './header/HeroAvatar';
import HeroInfo from './header/HeroInfo';
import AgencyMembershipCard from './contact/AgencyMembershipCard';

interface AgentProfileHeaderProps {
    agent: Agent;
    stats: AgentStats;
    activeListings: Property[];
    isAgencyAgent: string | false | undefined;
    agencyData: Agency | null;
    agencyGradient: string;
    headerGradient: string;
    savedAgent: boolean;
    isOwner: boolean | null | undefined;
    hasCoverImage: string | false | undefined;
    onBack: () => void;
    onSaveAgent: () => void;
    onShareAgent: () => void;
    onAgencyClick: () => void;
    onVisitAgency: () => void;
    onOpenEditModal: () => void;
}

/** The profile's top bar (agency or independent) and the hero: photo, name and figures, and the agency card. */
const AgentProfileHeader: React.FC<AgentProfileHeaderProps> = (p) => {
    const { agent, isAgencyAgent, agencyData } = p;
    const { currentUser } = useAppContext().state;
    // The signed-in agent sees their new photo at once (from the app state, not the fetched profile).
    const isCurrentUser = !!currentUser && agent.userId === currentUser.id;
    const avatarUrl = isCurrentUser && currentUser?.avatarUrl ? currentUser.avatarUrl : agent.avatarUrl;
    const actions = {
        savedAgent: p.savedAgent,
        isOwner: !!p.isOwner,
        onBack: p.onBack,
        onSaveAgent: p.onSaveAgent,
        onShareAgent: p.onShareAgent,
        onOpenEditModal: p.onOpenEditModal,
    };

    return (
        <>
            {isAgencyAgent ? (
                <AgencyNavBar
                    {...actions}
                    agent={agent}
                    headerGradient={p.headerGradient}
                    hasCoverImage={p.hasCoverImage}
                    onAgencyClick={p.onAgencyClick}
                />
            ) : (
                <IndependentNavBar {...actions} />
            )}

            <div className="bg-white border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10">
                    <div className="flex flex-col lg:flex-row items-center lg:items-start gap-4 sm:gap-6 lg:gap-8">
                        <HeroAvatar agent={agent} avatarUrl={avatarUrl} />
                        <HeroInfo
                            agent={agent}
                            stats={p.stats}
                            activeCount={p.activeListings.length}
                            isAgencyAgent={isAgencyAgent}
                            onAgencyClick={p.onAgencyClick}
                        />
                        {isAgencyAgent && agencyData && (
                            <div className="w-full lg:w-auto lg:min-w-[280px] xl:min-w-[320px]">
                                <AgencyMembershipCard agency={agencyData} gradient={p.agencyGradient} onVisitAgency={p.onVisitAgency} variant="hero" />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default AgentProfileHeader;
