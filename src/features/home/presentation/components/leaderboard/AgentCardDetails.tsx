import React from 'react';
import type { Agent } from '@/src/shared/types';
import { getAchievementBadge } from '@/src/features/agents';
import { SoftIcon } from '@/src/shared/illustrations';
import StatChip from './StatChip';

interface Props {
  agent: Agent;
  name: string;
  rank: number;
  score: number;
  t: (key: string, fallback?: string) => string;
}

/** Score, name, place, rating, sold/active figures and the achievement badge. */
const AgentCardDetails: React.FC<Props> = ({ agent, name, rank, score, t }) => {
  const isChamp = rank === 0;
  const badge = getAchievementBadge(agent);
  return (
    <>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '3px',
        background: isChamp ? 'linear-gradient(135deg, #FFD700, #FFA500)' : rank === 1 ? '#f1f5f9' : '#fdf4eb',
        borderRadius: '999px', padding: '3px 11px', marginBottom: '0.45rem',
      }}>
        <span style={{ fontSize: isChamp ? '0.82rem' : '0.72rem', fontWeight: 800, color: isChamp ? '#92710A' : '#475569' }}>
          {score} {t('topAgents.pts', 'pts')}
        </span>
      </div>

      <h3 style={{ fontSize: isChamp ? '1.05rem' : '0.9rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px', lineHeight: 1.2 }}>
        {name}
      </h3>

      {(agent.city || agent.country) && (
        <p style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '0.45rem' }}>
          {[agent.city, agent.country].filter(Boolean).join(', ')}
        </p>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', marginBottom: '0.5rem' }}>
        <span style={{ color: '#facc15', fontSize: '13px' }}>★</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{(agent.rating || 0).toFixed(1)}</span>
        {agent.totalReviews != null && <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>({agent.totalReviews})</span>}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.55rem', marginBottom: badge ? '0.6rem' : '0' }}>
        <StatChip size="agent" value={agent.propertiesSold || 0} label={t('topAgents.sold', 'sold')} />
        <StatChip size="agent" value={agent.activeListings || 0} label={t('topAgents.active', 'active')} />
      </div>

      {badge && (
        <div style={{
          display: 'inline-block', fontSize: '0.63rem', fontWeight: 700, color: badge.color,
          background: `${badge.color}16`, border: `1px solid ${badge.color}28`, borderRadius: '999px', padding: '2px 9px',
        }}>
          <SoftIcon name={badge.icon} className="inline-block w-3.5 h-3.5 mr-1 align-[-2px]" />{badge.label}
        </div>
      )}
    </>
  );
};

export default AgentCardDetails;
