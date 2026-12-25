import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { cn } from '@/src/shared/utils/cn';
import type { getAchievementBadge } from '../../../domain/agentScoring';

interface Props { agent: Agent; performanceScore: number; achievementBadge: ReturnType<typeof getAchievementBadge> }

/** The score and achievement badges; licensed and the active dot. */
export const AgentCardBadges: React.FC<Props> = ({ agent, performanceScore, achievementBadge }) => {
  const { t } = useTranslation(['agents', 'common']);
  return (
    <div className="flex items-start justify-between mb-4">
      {/* Ranking score */}
      <div className="flex items-center gap-1 flex-wrap">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-xs font-bold text-blue-600 shadow-[3px_3px_6px_rgba(0,0,0,0.06),-3px_-3px_6px_rgba(255,255,255,0.8)] transition-all duration-300 group-hover:text-blue-700">
          <SoftIcon name="chart" className="w-4 h-4" />
          <span>{performanceScore} pts</span>
          <SoftIcon name="trendUp" className="w-4 h-4" />
        </div>
        {achievementBadge && (
          <span
            className="px-2 py-1 rounded-full text-[10px] font-bold leading-none"
            style={{
              color: achievementBadge.color,
              background: `${achievementBadge.color}15`,
              border: `1px solid ${achievementBadge.color}28`,
            }}
          >
            <SoftIcon name={achievementBadge.icon} className="inline-block w-3.5 h-3.5 mr-1 align-[-2px]" />{achievementBadge.label}
          </span>
        )}
      </div>

      {/* Status & verified */}
      <div className="flex items-center gap-2">
        {agent.licenseVerified ? (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 shadow-[2px_2px_4px_rgba(0,0,0,0.1)] transition-all duration-300 group-hover:shadow-[0_0_12px_rgba(16,185,129,0.4)]">
            <SoftIcon name="shield" className="w-4 h-4" />
            <span className="text-[10px] font-bold text-white tracking-wide uppercase">{t('agents:card.licensed', 'Licensed')}</span>
          </div>
        ) : null}
        <div className="relative">
          <div
            className={cn(
              'h-3 w-3 rounded-full border-2 border-white transition-all duration-300 ',
              (agent.activeListings || 0) > 0
                ? 'bg-green-500 group-hover:shadow-[0_0_12px_rgba(34,197,94,0.5)]'
                : 'bg-gray-400'
            )}
          />
          {(agent.activeListings || 0) > 0 && (
            <div className="absolute inset-0 h-3 w-3 rounded-full bg-green-500 opacity-30" />
          )}
        </div>
      </div>
    </div>
  );
};
