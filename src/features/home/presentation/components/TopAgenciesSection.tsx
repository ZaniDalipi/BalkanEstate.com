import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import type { Agency } from '@/src/shared/types';
import { calcAgencyScore } from '@/src/features/agencies';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { topAgenciesQuery } from '../queries/homeQueries';
import AgencyPodiumCard from './leaderboard/AgencyPodiumCard';
import LeaderboardHeader from './leaderboard/LeaderboardHeader';
import { PodiumLayout } from './leaderboard/PodiumLayout';

/** Placeholders shaped like three agency cards on their pillars. */
const AgencyPodiumSkeleton: React.FC = () => (
  <div className="flex justify-center gap-4 px-4" style={{ maxWidth: '860px', margin: '0 auto' }}>
    {[0, 1, 2].map((i) => (
      <div key={i} className="flex-1 flex flex-col items-center ">
        <div className="w-full max-w-[230px] rounded-2xl bg-white/80 overflow-hidden">
          <div className="h-16 bg-slate-200" />
          <div className="p-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-200 mx-auto -mt-8 mb-3" />
            <div className="h-4 bg-slate-200 rounded w-28 mx-auto mb-2" />
            <div className="h-3 bg-slate-100 rounded w-20 mx-auto" />
          </div>
        </div>
        <div className="w-full max-w-[230px] h-[160px] rounded-t-2xl bg-slate-100/50 mt-[-20px]" />
      </div>
    ))}
  </div>
);

/** The three leading agencies on a podium; nothing when there are none. */
const TopAgenciesSection: React.FC = () => {
  const { t: rawT } = useTranslation('home');
  const t = useCallback((key: string, fallback?: string): string => rawT(key, { defaultValue: fallback }) as string, [rawT]);
  const openAgency = useCallback((agency: Agency) => {
    navigate(paths.agencyOf(agency), { direction: 'up' });
  }, []);
  const { data: agencies = [], isLoading } = useQuery(topAgenciesQuery);

  if (!isLoading && agencies.length === 0) return null;
  const topScore = agencies.length > 0 ? calcAgencyScore(agencies[0]) : 0;

  return (
    <section style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)', padding: '4rem 1rem 0' }}>
      <style>{`
        @keyframes tas-agency-bounce {
          0%, 100% { transform: translateX(-50%) translateY(0px); }
          50%       { transform: translateX(-50%) translateY(-5px); }
        }
      `}</style>
      <LeaderboardHeader
        badge={t('topAgencies.badge', 'Top Agencies')}
        title={t('topAgencies.title', 'Leading Real Estate Agencies')}
        subtitle={t('topAgencies.subtitle', 'Ranked by listings, team size and years in business')}
      />
      {isLoading ? <AgencyPodiumSkeleton /> : (
        <PodiumLayout
          entries={agencies}
          keyOf={(a) => a._id}
          heights={[240, 300, 200]}
          shortHeight={180}
          maxWidth="860px"
          desktopStyle={{ margin: '0 auto', gap: '1rem' }}
          renderCard={(agency, rank, podiumHeight) => (
            <AgencyPodiumCard
              agency={agency} rank={rank} podiumHeight={podiumHeight}
              score={calcAgencyScore(agency)} topScore={topScore} onAgencyClick={openAgency} t={t}
            />
          )}
        />
      )}
    </section>
  );
};

export default TopAgenciesSection;
