import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { ChevronRightIcon } from '@/src/shared/icons';
import { slugify } from '@/src/shared/utils/slug';
import { getPublicAgency } from '@/src/features/agencies';
import { cn } from '@/src/shared/utils/cn';
import { calcScore, getAchievementBadge } from '../../domain/agentScoring';
import { isAgencyMember } from '../../domain/agentCard';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useRevealOnScroll } from './card/useRevealOnScroll';
import { AgentCardBadges } from './card/AgentCardBadges';
import { AgentCardIdentity } from './card/AgentCardIdentity';
import { AgentCardStats } from './card/AgentCardStats';
import { RankingScoreBar } from './card/RankingScoreBar';

interface AgentCardProps {
  agent: Agent;
  index?: number;
}

/**
 * An agent in the directory: badges, photo and name, rating and tags, the
 * key numbers, the ranking score and a link to the profile. Fades in when
 * scrolled to, staggered by its position.
 */
const AgentCard: React.FC<AgentCardProps> = ({ agent, index = 0 }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { cardRef, isVisible, progressAnimated } = useRevealOnScroll<HTMLDivElement>(index);
  const [isHovered, setIsHovered] = useState(false);

  const performanceScore = calcScore(agent);
  const achievementBadge = getAchievementBadge(agent);

  const handleSelectAgent = () => {
    const agentIdentifier = agent.agentId || agent.id;
    navigate(paths.agent(agentIdentifier), { direction: 'up' });
  };

  const handleAgencyClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAgencyMember(agent)) return;
    const agencyIdentifier = agent.agencyId || slugify(agent.agencyName ?? '');
    try {
      const agency = await getPublicAgency(agencyIdentifier);
      if (agency) navigate(paths.agencyOf(agency), { state: { agency }, direction: 'up' });
    } catch {
      // The user stays on the list.
    }
  };

  return (
    <div
      ref={cardRef}
      className={cn(
        'group relative rounded-2xl bg-white p-6 w-full overflow-visible',
        'shadow-[8px_8px_16px_rgba(0,0,0,0.08),-8px_-8px_16px_rgba(255,255,255,0.9)]',
        'transition-all duration-500 cursor-pointer',
        'hover:shadow-[12px_12px_24px_rgba(0,0,0,0.12),-12px_-12px_24px_rgba(255,255,255,1)]',
        'hover:scale-[1.02] ',
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      )}
      style={{ transitionDelay: `${index * 100}ms` }}
      onClick={handleSelectAgent}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      data-pressable
    >
      {/* Top badges row */}
      <AgentCardBadges agent={agent} performanceScore={performanceScore} achievementBadge={achievementBadge} />

      <AgentCardIdentity agent={agent} />

      {/* Divider */}
      <div className="relative my-4">
        <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-0.5 bg-primary rounded-full transform scale-0 group-hover:scale-100 transition-transform duration-500" />
      </div>


      <AgentCardStats agent={agent} performanceScore={performanceScore} onAgencyClick={handleAgencyClick} />

      <RankingScoreBar performanceScore={performanceScore} progressAnimated={progressAnimated} isHovered={isHovered} />

      {/* Action buttons */}
      <div className="mt-5 flex gap-2">
        <button
          className="flex-1 rounded-full bg-white py-3 text-sm font-semibold text-blue-600 shadow-[4px_4px_8px_rgba(0,0,0,0.06),-4px_-4px_8px_rgba(255,255,255,0.8)] transition-all duration-300 hover:shadow-[2px_2px_4px_rgba(0,0,0,0.04),-2px_-2px_4px_rgba(255,255,255,0.6)] hover:scale-[0.97] active:scale-95 group-hover:bg-blue-50 flex items-center justify-center gap-2"
          onClick={handleSelectAgent}
        >
          <span>{t('agents:card.viewProfile')}</span>
          <ChevronRightIcon className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Animated border on hover */}
      <div className="absolute inset-0 rounded-2xl border border-blue-200 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
    </div>
  );
};

export default React.memo(AgentCard);
