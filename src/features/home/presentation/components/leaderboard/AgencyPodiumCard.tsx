import React from 'react';
import type { Agency } from '@/src/shared/types';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import { AGENCY_MEDALS, GAP_PILL } from './podiumMedals';
import { activateOnKey, revealStyle, useRevealOnScroll } from './useRevealOnScroll';
import AgencyCardBody from './AgencyCardBody';
import PodiumPillar from './PodiumPillar';

interface Props {
  agency: Agency;
  rank: number;
  podiumHeight: number;
  score: number;
  topScore: number;
  onAgencyClick: (agency: Agency) => void;
  t: (key: string, fallback?: string) => string;
}

/** One agency on the podium: crown for the first, the card with its cover, and the pillar. */
const AgencyPodiumCard: React.FC<Props> = ({ agency, rank, podiumHeight, score, topScore, onAgencyClick, t }) => {
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>();
  const medal = AGENCY_MEDALS[rank];
  const isChamp = rank === 0;
  const gap = rank > 0 ? topScore - score : 0;
  // podiumHeight 0 = stacked layout (mobile), where there is no pillar to sit on
  // and the card must not pull itself down over the section edge.
  const showPillar = podiumHeight > 0;
  const name = agency.name || 'Agency';
  const maxWidth = isChamp ? '280px' : '230px';
  const open = () => onAgencyClick(agency);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: isChamp ? '1.2' : '1', minWidth: 0, position: 'relative' }}>
      {/* Crown sits OUTSIDE the card so it isn't clipped by overflow:hidden */}
      {isChamp && (
        <div style={{
          position: 'absolute', top: '-18px', left: '50%', transform: 'translateX(-50%)', zIndex: 20,
          fontSize: '26px', lineHeight: 1, filter: 'drop-shadow(0 4px 10px rgba(255,180,0,0.7))',
          animation: visible ? 'tas-agency-bounce 2.4s ease-in-out infinite' : 'none', pointerEvents: 'none',
        }}><SoftIcon name="crown" className="w-9 h-9" /></div>
      )}

      <div
        ref={ref}
        onClick={open}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => activateOnKey(e, open)}
        style={{
          width: '100%', maxWidth, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)',
          borderRadius: '24px', overflow: 'hidden', position: 'relative',
          boxShadow: '0 20px 40px -10px rgba(0,0,0,0.12), 0 0 0 1px rgba(255,255,255,0.8)',
          marginBottom: showPillar ? '-30px' : '0', zIndex: 10, cursor: 'pointer',
          ...revealStyle(visible, rank),
        }}
      >
        <div style={{
          height: isChamp ? '80px' : '64px',
          background: agency.coverImage
            ? `url(${optimizeImageUrl(agency.coverImage, { width: 560, quality: 'auto', crop: 'fill' })}) center/cover`
            : 'linear-gradient(135deg, #0f172a, #1e293b)',
          position: 'relative',
        }}>
          {!isChamp && (
            <div style={{
              position: 'absolute', top: '8px', right: '8px', width: '26px', height: '26px', borderRadius: '50%',
              background: medal.gradient, boxShadow: `0 4px 12px ${medal.glow}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '10px', fontWeight: 800, color: medal.text, border: '2px solid rgba(255,255,255,0.9)',
            }}>
              {rank + 1}
            </div>
          )}
          {gap > 0 && (
            <div style={{ ...GAP_PILL, position: 'absolute', bottom: '6px', right: '8px', fontSize: '0.55rem', padding: '2px 6px', boxShadow: '0 2px 6px rgba(232,50,10,0.4)' }}>
              {t('topAgencies.ptsToTop', '{{gap}} pts to #1').replace('{{gap}}', String(gap))}
            </div>
          )}
        </div>

        <AgencyCardBody agency={agency} name={name} rank={rank} score={score} t={t} />
      </div>

      {showPillar && (
        <PodiumPillar
          height={podiumHeight} maxWidth={maxWidth}
          background={`linear-gradient(180deg, ${medal.bg}18 0%, ${medal.bg}06 100%)`}
          border={`${medal.bg}28`} label={`#${rank + 1}`} labelSize={isChamp ? '3.5rem' : '2.5rem'}
          labelColor={`${medal.bg}25`} lineColor={`${medal.bg}55`}
        />
      )}
    </div>
  );
};

export default AgencyPodiumCard;
