import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { UsersIcon } from '@/constants';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import CardSkeletons from './CardSkeletons';
import SavedAgentCard from './SavedAgentCard';
import SavedEmptyState from './SavedEmptyState';

/** The saved agents, or a way to find some. */
const SavedAgentsTab: React.FC<{ agents: Agent[]; isLoading: boolean }> = ({ agents, isLoading }) => {
  const { t } = useTranslation('property');
  if (isLoading) return <CardSkeletons logoShape="rounded-full" />;
  if (agents.length === 0) {
    return (
      <SavedEmptyState
        icon={<UsersIcon className="w-10 h-10 text-purple-400" />}
        tint="from-purple-100 to-indigo-100"
        spheres={{ large: 'purple', small: 'cyan' }}
        title={t('property:saved.agents.noSaved')}
        text={t('property:saved.agents.clickHeart')}
        action={{ label: t('property:saved.agents.browseAgents'), onClick: () => navigate(paths.agents(), { direction: 'forward' }) }}
      />
    );
  }
  const open = (agent: Agent) => navigate(paths.agent(agent.agentId || agent.id), { direction: 'up' });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {agents.map(agent => <SavedAgentCard key={agent.id} agent={agent} onOpen={open} />)}
    </div>
  );
};

export default SavedAgentsTab;
