import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import type { Agent } from '@/src/shared/types';
import { calcScore } from '@/src/features/agents';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { topAgentsQuery } from '../queries/homeQueries';
import AgentPodiumCard from './leaderboard/AgentPodiumCard';
import LeaderboardHeader from './leaderboard/LeaderboardHeader';
import { PodiumLayout } from './leaderboard/PodiumLayout';

/** Placeholders shaped like three podium cards. */
const AgentPodiumSkeleton: React.FC = () => (
  <div className="flex justify-center gap-4 px-4" style={{ maxWidth: '800px', margin: '0 auto' }}>
    {[0, 1, 2].map((i) => (
      <div key={i} className="flex-1 flex flex-col items-center ">
        <div className="w-full max-w-[220px] rounded-2xl bg-white/80 p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-200 mx-auto mb-3" />
          <div className="h-4 bg-slate-200 rounded w-24 mx-auto mb-2" />
          <div className="h-3 bg-slate-100 rounded w-16 mx-auto" />
        </div>
        <div className="w-full max-w-[220px] h-[200px] rounded-t-2xl bg-slate-100/50 mt-[-20px]" />
      </div>
    ))}
  </div>
);

/** The three best agents on a podium; nothing when there are none. */
const TopAgentsSection: React.FC = () => {
  const { t: rawT } = useTranslation('home');
  const t = useCallback((key: string, fallback?: string): string => rawT(key, { defaultValue: fallback }) as string, [rawT]);
  const openAgent = useCallback((agent: Agent) => {
    navigate(paths.agent(String(agent.agentId || agent.id)), { direction: 'up' });
  }, []);
  const { data: agents = [], isLoading } = useQuery(topAgentsQuery);

  if (!isLoading && agents.length === 0) return null;
  const topScore = agents.length > 0 ? calcScore(agents[0]) : 0;

  return (
    <section style={{ background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)', padding: '4rem 1rem 0' }}>
      <style>{`
        @keyframes tas-bounce {
          0%, 100% { transform: translateX(-50%) translateY(0px); }
          50%       { transform: translateX(-50%) translateY(-5px); }
        }
      `}</style>
      <LeaderboardHeader
        badge={t('topAgents.badge', 'Top Agents')}
        title={t('topAgents.title', 'Meet Our Best Performing Agents')}
        subtitle={t('topAgents.subtitle', 'Ranked by client ratings, sales, active listings and reviews')}
      />
      {isLoading ? <AgentPodiumSkeleton /> : (
        <PodiumLayout
          entries={agents}
          keyOf={(a) => a.id}
          heights={[280, 340, 240]}
          shortHeight={200}
          maxWidth="800px"
          desktopStyle={{ margin: '2rem auto 0', gap: '2rem' }}
          renderCard={(agent, rank, podiumHeight) => (
            <AgentPodiumCard
              agent={agent} rank={rank} podiumHeight={podiumHeight}
              score={calcScore(agent)} topScore={topScore} onAgentClick={openAgent} t={t}
            />
          )}
        />
      )}
    </section>
  );
};

export default TopAgentsSection;
