import React from 'react';
import type { Agent, Agency, User } from '@/src/shared/types/models';
import { AgentInquiryModal } from '@/src/features/inquiries';
import { DEFAULT_HEADER_GRADIENT, type AppraisalFormData, type ConsultationFormData, type MarketInsights } from '../../domain/agentProfile';
import ContactAgentCard from './contact/ContactAgentCard';
import AgencyMembershipCard from './contact/AgencyMembershipCard';
import AppraisalCard from './contact/AppraisalCard';
import SimilarAgentsList from './contact/SimilarAgentsList';
import SidebarCredentials from './contact/SidebarCredentials';
import QuickStats from './contact/QuickStats';
import AppraisalDialog from './contact/AppraisalDialog';
import ConsultationDialog from './contact/ConsultationDialog';

interface AgentContactActionsProps {
    agent: Agent;
    firstName: string;
    isAgencyAgent: string | false | undefined;
    agencyData?: Agency | null;
    agencyGradient?: string;
    onVisitAgency?: () => void;
    similarAgents: Agent[];
    loadingSimilarAgents: boolean;
    showAppraisalModal: boolean;
    setShowAppraisalModal: (show: boolean) => void;
    showConsultationModal: boolean;
    setShowConsultationModal: (show: boolean) => void;
    showInquiryModal: boolean;
    setShowInquiryModal: (show: boolean) => void;
    appraisalForm: AppraisalFormData;
    setAppraisalForm: React.Dispatch<React.SetStateAction<AppraisalFormData>>;
    consultationForm: ConsultationFormData;
    setConsultationForm: React.Dispatch<React.SetStateAction<ConsultationFormData>>;
    isSubmitting: boolean;
    currentUser: User | null;
    onRequestAppraisal: () => void;
    onSubmitAppraisal: (e: React.FormEvent) => void;
    onSubmitConsultation: (e: React.FormEvent) => void;
    onRequestMarketReport: () => void;
    onSelectSimilarAgent: (agent: Agent) => void;
    onViewMoreAgents: () => void;
    marketInsights?: MarketInsights;
}

/** The profile's side column: reaching the agent, their agency, appraisal, similar agents, credentials, quick stats; and the request dialogs. */
const AgentContactActions: React.FC<AgentContactActionsProps> = (p) => {
    const { agent, currentUser } = p;
    return (
        <>
            <ContactAgentCard agent={agent} firstName={p.firstName} onSendInquiry={() => p.setShowInquiryModal(true)} />
            <AgentInquiryModal
                agent={{
                    id: agent.id,
                    userId: agent.userId,
                    agentId: agent.agentId,
                    name: agent.name,
                    avatarUrl: agent.avatarUrl,
                    agencyName: agent.agencyName,
                    city: agent.city,
                    country: agent.country,
                }}
                isOpen={p.showInquiryModal}
                onClose={() => p.setShowInquiryModal(false)}
                defaultName={currentUser?.name || ''}
                defaultEmail={currentUser?.email || ''}
                defaultPhone={currentUser?.phone || ''}
            />
            {p.isAgencyAgent && p.agencyData && (
                <AgencyMembershipCard agency={p.agencyData} gradient={p.agencyGradient ?? DEFAULT_HEADER_GRADIENT} onVisitAgency={p.onVisitAgency} />
            )}
            <AppraisalCard firstName={p.firstName} onRequestAppraisal={p.onRequestAppraisal} />
            <SimilarAgentsList
                agent={agent}
                isAgencyAgent={p.isAgencyAgent}
                similarAgents={p.similarAgents}
                loading={p.loadingSimilarAgents}
                onSelectSimilarAgent={p.onSelectSimilarAgent}
                onViewMoreAgents={p.onViewMoreAgents}
            />
            <SidebarCredentials agent={agent} />
            <QuickStats insights={p.marketInsights} onRequestMarketReport={p.onRequestMarketReport} />
            {p.showAppraisalModal && (
                <AppraisalDialog
                    form={p.appraisalForm}
                    onChange={p.setAppraisalForm}
                    isSubmitting={p.isSubmitting}
                    onSubmit={p.onSubmitAppraisal}
                    onClose={() => p.setShowAppraisalModal(false)}
                />
            )}
            {p.showConsultationModal && (
                <ConsultationDialog
                    form={p.consultationForm}
                    onChange={p.setConsultationForm}
                    isSubmitting={p.isSubmitting}
                    onSubmit={p.onSubmitConsultation}
                    onClose={() => p.setShowConsultationModal(false)}
                />
            )}
        </>
    );
};

export default AgentContactActions;
