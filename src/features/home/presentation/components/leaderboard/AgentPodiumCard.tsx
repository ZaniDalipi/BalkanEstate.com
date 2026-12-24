import React from 'react';
import type { Agent } from '@/src/shared/types';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { nameInitials } from '../../../domain/nameInitials';
import { AGENT_MEDALS, GAP_PILL } from './podiumMedals';
import { activateOnKey, revealStyle, useRevealOnScroll } from './useRevealOnScroll';
import AgentCardDetails from './AgentCardDetails';
import PodiumPillar from './PodiumPillar';

interface Props {
  agent: Agent;
  rank: number;
  podiumHeight: number;
  score: number;
  topScore: number;
  onAgentClick: (agent: Agent) => void;
  t: (key: string, fallback?: string) => string;
}

/** One agent on the podium: the card (rises into view) and, with a height, its pillar. */
const AgentPodiumCard: React.FC<Props> = ({ agent, rank, podiumHeight, score, topScore, onAgentClick, t }) => {
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>();
  const m = AGENT_MEDALS[rank];
  const gap = rank > 0 ? topScore - score : 0;
  const isChamp = rank === 0;
  const name = agent.name || 'Agent';
  const maxWidth = isChamp ? '260px' : '220px';
  const open = () => onAgentClick(agent);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: isChamp ? '1.2' : '1', minWidth: 0 }}>
      <div
        ref={ref}
        onClick={open}
        role="button" tabIndex={0}
        onKeyDown={(e) => activateOnKey(e, open)}
        style={{
          width: '100%', maxWidth,
          background: isChamp ? 'linear-gradient(145deg, #fffef5 0%, #ffffff 60%, #fffbeb 100%)' : 'rgba(255,255,255,0.96)',
          backdropFilter: 'blur(20px)', borderRadius: '24px',
          padding: isChamp ? '1.75rem 1.25rem 1.25rem' : '1.5rem 1rem 1rem',
          textAlign: 'center', position: 'relative',
          boxShadow: isChamp
            ? `0 28px 56px -14px ${m.glowStrong}, 0 0 0 1.5px rgba(255,215,0,0.35), 0 8px 20px rgba(0,0,0,0.07)`
            : `0 20px 40px -10px rgba(0,0,0,0.1), 0 0 0 1px rgba(255,255,255,0.8)`,
          marginBottom: podiumHeight > 0 ? '-30px' : '0', zIndex: 10, cursor: 'pointer',
          ...revealStyle(visible, rank),
        }}
      >
        {!isChamp && (
          <div style={{
            position: 'absolute', top: '-14px', left: '50%', transform: 'translateX(-50%)',
            width: '30px', height: '30px', borderRadius: '50%',
            background: `linear-gradient(135deg, ${m.border}, ${m.border}bb)`, boxShadow: `0 4px 12px ${m.glow}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '11px', fontWeight: 800, color: m.textColor, border: '2px solid rgba(255,255,255,0.9)',
          }}>
            {rank + 1}
          </div>
        )}

        {gap > 0 && (
          <div style={{ ...GAP_PILL, position: 'absolute', top: '-10px', right: '10px', fontSize: '0.58rem', padding: '2px 7px', boxShadow: '0 2px 8px rgba(232,50,10,0.45)' }}>
            {t('topAgents.ptsToTop', '{{gap}} pts to #1').replace('{{gap}}', String(gap))}
          </div>
        )}

        <div style={{
          width: isChamp ? '84px' : '66px', height: isChamp ? '84px' : '66px', borderRadius: '50%',
          margin: isChamp ? '1rem auto 0.75rem' : '0.5rem auto 0.75rem', overflow: 'hidden',
          border: `3px solid ${m.border}`, boxShadow: `0 0 0 3px rgba(255,255,255,0.9), 0 0 22px ${m.glow}`, background: '#f1f5f9',
        }}>
          {agent.avatarUrl ? (
            <img
              src={optimizeImageUrl(agent.avatarUrl, { width: 160, quality: 'auto', crop: 'fill' })}
              alt={name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              loading="eager"
            />
          ) : (
            // No photo: the agent's initials as plain text, not a generated avatar.
            <div
              aria-label={name}
              role="img"
              style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isChamp ? '1.6rem' : '1.25rem', fontWeight: 700, color: '#475569' }}
            >
              {nameInitials(name)}
            </div>
          )}
        </div>

        <AgentCardDetails agent={agent} name={name} rank={rank} score={score} t={t} />
      </div>

      {podiumHeight > 0 && (
        <PodiumPillar
          height={podiumHeight} maxWidth={maxWidth}
          background={`linear-gradient(180deg, ${m.pillarFrom} 0%, ${m.pillarTo} 100%)`}
          border={`${m.border}28`} label={m.label} labelSize={isChamp ? '4rem' : '3rem'}
          labelColor={`${m.border}28`} lineColor={`${m.border}55`}
        />
      )}
    </div>
  );
};

export default AgentPodiumCard;
