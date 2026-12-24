import React from 'react';
import type { Agency } from '@/src/shared/types';
import { getAgencyAchievementBadge } from '@/src/features/agencies';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import StatChip from './StatChip';

interface Props {
  agency: Agency;
  name: string;
  rank: number;
  score: number;
  t: (key: string, fallback?: string) => string;
}

/** The logo over the cover, then score, name, place, figures, type tag and badge. */
const AgencyCardBody: React.FC<Props> = ({ agency, name, rank, score, t }) => {
  const isChamp = rank === 0;
  const badge = getAgencyAchievementBadge(agency);
  const initials = name.split(' ').map((n) => n[0]).join('').slice(0, 2);
  return (
    <>
      <div style={{
        width: isChamp ? '64px' : '52px', height: isChamp ? '64px' : '52px', borderRadius: '16px',
        margin: `${isChamp ? '-32px' : '-26px'} auto 0.5rem`, overflow: 'hidden', border: '3px solid white',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)', background: '#f8fafc',
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 2,
      }}>
        {agency.logo ? (
          <img
            src={optimizeImageUrl(agency.logo, { width: 128, quality: 'auto', crop: 'fill' })}
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            loading="eager"
          />
        ) : (
          <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#64748b' }}>{initials}</span>
        )}
      </div>

      <div style={{ padding: '0 1rem 1.25rem', textAlign: 'center' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '3px',
          background: isChamp ? 'linear-gradient(135deg, #FFD700, #FFA500)' : '#f1f5f9',
          borderRadius: '999px', padding: '2px 10px', marginBottom: '0.4rem',
        }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: isChamp ? '#92710A' : '#475569' }}>
            {score} {t('topAgencies.pts', 'pts')}
          </span>
        </div>

        <h3 style={{ fontSize: isChamp ? '1rem' : '0.9rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {name}
        </h3>

        {(agency.city || agency.country) && (
          <p style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '0.6rem' }}>
            {[agency.city, agency.country].filter(Boolean).join(', ')}
          </p>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
          <StatChip size="agency" value={agency.totalProperties || 0} label={t('topAgencies.listings', 'listings')} />
          <StatChip size="agency" value={agency.totalAgents || 0} label={t('topAgencies.agents', 'agents')} />
          {agency.yearsInBusiness != null && (
            <StatChip size="agency" value={agency.yearsInBusiness} label={t('topAgencies.years', 'yrs')} />
          )}
        </div>

        {agency.type && agency.type !== 'standard' && (
          <div style={{
            display: 'inline-block', marginTop: '0.5rem', padding: '2px 8px', borderRadius: '6px',
            fontSize: '0.65rem', fontWeight: 600, textTransform: 'capitalize',
            background: agency.type === 'luxury' ? 'rgba(255,215,0,0.12)' : 'rgba(2,82,205,0.08)',
            color: agency.type === 'luxury' ? '#92710A' : '#0252CD',
          }}>
            {agency.type}
          </div>
        )}

        {badge && (
          <div style={{
            display: 'inline-block', marginTop: '0.4rem', marginLeft: '4px', fontSize: '0.6rem', fontWeight: 700,
            color: badge.color, background: `${badge.color}15`, border: `1px solid ${badge.color}28`, borderRadius: '999px', padding: '2px 8px',
          }}>
            <SoftIcon name={badge.icon} className="inline-block w-3.5 h-3.5 mr-1 align-[-2px]" />{badge.label}
          </div>
        )}
      </div>
    </>
  );
};

export default AgencyCardBody;
