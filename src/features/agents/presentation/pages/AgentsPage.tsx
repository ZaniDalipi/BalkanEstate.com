import React from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import type { AgentPage } from '../../data/agentDirectoryApi';
import { agentKeys } from '../../data/agentKeys';
import { useAgent } from '../hooks/useAgent';
import AgentProfilePage from './AgentProfilePage';
import AgentsDirectory from '../components/directory/AgentsDirectory';

/** `/agents` and `/agents/:agentId`; an agent nobody has leads to the directory. */
const AgentsPage: React.FC = () => {
  const { t } = useTranslation('common');
  const agentId = useParams().agentId ?? null;
  const queryClient = useQueryClient();
  const { agent: loaded, isLoading } = useAgent(agentId);

  if (!agentId) return <AgentsDirectory />;

  // Opened from the list: its card already holds the profile's first screen.
  const listed = queryClient
    .getQueriesData<InfiniteData<AgentPage>>({ queryKey: agentKeys.directories() })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.agents) ?? [])
    .find((agent) => [agent.agentId, agent.id, agent.userId].includes(agentId));
  const agent = loaded ?? listed;
  if (agent) return <AgentProfilePage key={agent.agentId || agent.id} agent={agent} />;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">{t('loading')}</p>
        </div>
      </div>
    );
  }
  return <AgentsDirectory />;
};

export default AgentsPage;
