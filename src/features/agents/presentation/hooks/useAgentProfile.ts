import { useEffect, useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { Agent } from '@/src/shared/types/models';
import { useTrackView } from '@/src/features/analytics';
import { getPublicAgency } from '@/src/features/agencies';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import {
  agencyNameOf, agentStats, hasValidBalkanCoordinates, isProfileOwner, marketInsightsOf,
} from '../../domain/agentProfile';
import { useFreshAgent } from './profile/useFreshAgent';
import { useAgentListings } from './profile/useAgentListings';
import { useAgentCircle } from './profile/useAgentCircle';
import { useSavedAgent } from './profile/useSavedAgent';
import { useAgentAchievements } from './profile/useAgentAchievements';
import { useAgentCredentials } from './profile/useAgentCredentials';
import { useAgentOutreach } from './profile/useAgentOutreach';
import { useAgentProfileEdit } from './profile/useAgentProfileEdit';
import { useShareAgent } from './profile/useShareAgent';

export type {
  AgentStats, MarketInsights, EditFormData, AppraisalFormData, ConsultationFormData,
} from '../../domain/agentProfile';

/** Scrolls the page (and its main scroll container) to the top when another agent is shown. */
function useScrollTopOn(key: string) {
  useEffect(() => {
    const mainContent = document.getElementById('main-content');
    if (mainContent) mainContent.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [key]);
}

/**
 * Everything the agent profile page shows and does, composed from small hooks:
 * the agent (refreshed), listings, colleagues, saved state, awards, credentials,
 * reaching the agent, the owner's edit dialog and sharing.
 */
export function useAgentProfile({ agent }: { agent: Agent }) {
  const { state, dispatch } = useAppContext();
  const { currentUser } = state;
  useTrackView({ entityType: 'agent', entityId: agent.id, enabled: !!agent.id });
  useScrollTopOn(agent.id);

  const [activeTab, setActiveTab] = useState<'overview' | 'listings' | 'reviews'>('overview');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [mapCardOpen, setMapCardOpen] = useState(false);

  const isAgencyAgent = agencyNameOf(agent);
  const isOwner = isProfileOwner(currentUser, agent);
  const agentUserId = agent.userId || agent.id;

  const { agentData, setSavedAgentData, refreshAgent } = useFreshAgent(agent);
  const listings = useAgentListings(agent);
  const circle = useAgentCircle(agent, isAgencyAgent);
  const saved = useSavedAgent(agent.id);
  const achievements = useAgentAchievements(String(agentUserId || ''));
  const credentials = useAgentCredentials(String(agentUserId || ''), isOwner);
  const outreach = useAgentOutreach(agent);
  const edit = useAgentProfileEdit(agentData, updated => setSavedAgentData(prev => ({ ...prev, ...updated })));
  const share = useShareAgent(agent, isAgencyAgent);

  const goToAgency = (agency: Parameters<typeof paths.agencyOf>[0]) => navigate(paths.agencyOf(agency), { state: { agency } });

  const handleAgencyClick = async () => {
    if (!agent.agencyId) return;
    try {
      const agency = await getPublicAgency(agent.agencyId);
      if (agency) goToAgency(agency);
    } catch {
      // The user stays on the profile.
    }
  };

  /** After a licence is submitted: the agent is reloaded (what was saved here gives way to it). */
  const handleLicenseSubmitted = async () => {
    const result = await refreshAgent();
    if (result.data) setSavedAgentData({});
  };

  return {
    dispatch,
    currentUser,
    isLoadingProperties: listings.isLoadingProperties,
    agentData,

    activeTab, setActiveTab,
    showReviewForm, setShowReviewForm,
    savedAgent: saved.savedAgent,
    showShareToast: share.showShareToast,
    similarAgents: circle.similarAgents,
    loadingSimilarAgents: circle.loadingSimilarAgents,
    showAppraisalModal: outreach.showAppraisalModal, setShowAppraisalModal: outreach.setShowAppraisalModal,
    showConsultationModal: outreach.showConsultationModal, setShowConsultationModal: outreach.setShowConsultationModal,
    showMarketReportModal: outreach.showMarketReportModal, setShowMarketReportModal: outreach.setShowMarketReportModal,
    showInquiryModal: outreach.showInquiryModal, setShowInquiryModal: outreach.setShowInquiryModal,
    appraisalForm: outreach.appraisalForm, setAppraisalForm: outreach.setAppraisalForm,
    consultationForm: outreach.consultationForm, setConsultationForm: outreach.setConsultationForm,
    isSubmitting: outreach.isSubmitting,
    agencyGradient: circle.agencyGradient,
    mapCardOpen, setMapCardOpen,
    agencyData: circle.agencyData,
    isEditModalOpen: edit.isEditModalOpen, setIsEditModalOpen: edit.setIsEditModalOpen,
    isSavingProfile: edit.isSavingProfile,
    agentAchievements: achievements.agentAchievements,
    agentCredentials: credentials.agentCredentials, setAgentCredentials: credentials.setAgentCredentials,
    loadingProperties: listings.loadingProperties,
    editForm: edit.editForm, setEditForm: edit.setEditForm,

    isAgencyAgent,
    hasValidCoordinates: hasValidBalkanCoordinates(agent.lat, agent.lng),
    allAgentProperties: listings.allAgentProperties,
    activeListings: listings.activeListings,
    soldProperties: listings.soldProperties,
    rentedProperties: listings.rentedProperties,
    stats: agentStats(agent, isAgencyAgent),
    marketInsights: marketInsightsOf(listings.allAgentProperties, agent),
    firstName: agent.name?.split(' ')[0] || 'Agent',
    canWriteReview: !!currentUser && currentUser.id !== agentUserId,
    isOwner,
    agentUserId,
    headerGradient: circle.agencyGradient,
    hasCoverImage: (isAgencyAgent && agent.agencyCoverImage ? agent.agencyCoverImage : false) as string | false,

    handleBack: () => navigate(paths.agents()),
    handleSaveAgent: saved.handleSaveAgent,
    handleShareAgent: share.handleShareAgent,
    handleContactAgent: outreach.handleContactAgent,
    handleRequestAppraisal: outreach.handleRequestAppraisal,
    handleSubmitAppraisal: outreach.handleSubmitAppraisal,
    handleScheduleConsultation: outreach.handleScheduleConsultation,
    handleSubmitConsultation: outreach.handleSubmitConsultation,
    handleRequestMarketReport: outreach.handleRequestMarketReport,
    handleMarketReportContact: outreach.handleMarketReportContact,
    handleSearchAllProperties: () => navigate(paths.search()),
    handleVisitAgency: () => { if (circle.agencyData) goToAgency(circle.agencyData); },
    handleViewMoreAgents: () => navigate(paths.agents()),
    handleSelectSimilarAgent: (selected: Agent) => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      navigate(paths.agent(selected.agentId || selected.id));
    },
    handleAgencyClick,
    handleOpenEditModal: edit.handleOpenEditModal,
    handleSaveProfile: edit.handleSaveProfile,
    handleAddArrayItem: edit.handleAddArrayItem,
    handleRemoveArrayItem: edit.handleRemoveArrayItem,
    handleAddAchievement: achievements.handleAddAchievement,
    handleEditAchievement: achievements.handleEditAchievement,
    handleDeleteAchievement: achievements.handleDeleteAchievement,
    handleViewProperty: (propertyId: string) => navigate(paths.property(propertyId)),
    handleLicenseSubmitted,
  };
}

export type UseAgentProfileReturn = ReturnType<typeof useAgentProfile>;
