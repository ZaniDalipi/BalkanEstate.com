import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const Tile: React.FC<{ icon: SoftIconName; tint: string; value: React.ReactNode; label: string }> = ({ icon, tint, value, label }) => (
  <div className="text-center p-4 rounded-xl border border-slate-200/60" style={{ background: tint }}>
    <SoftIcon name={icon} className="w-10 h-10 mx-auto mb-2" />
    <div className="text-2xl font-bold text-slate-900">{value}</div>
    <div className="text-xs text-slate-500 font-medium">{label}</div>
  </div>
);

/** Listings, agents, years and rating in four tiles. */
const AboutStatsRow: React.FC<{ agency: AgencyDetail; listings: number; agents: number }> = ({ agency, listings, agents }) => {
  const t = useAgencyT();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
      <Tile icon="home" tint="rgba(59, 130, 246, 0.05)" value={listings || 0} label={t('agencyDetails:stats.totalListings')} />
      <Tile icon="users" tint="rgba(16, 185, 129, 0.05)" value={agents || 0} label={t('agencyDetails:stats.totalAgents')} />
      <Tile
        icon="calendar" tint="rgba(139, 92, 246, 0.05)"
        value={agency.yearsInBusiness ? `${agency.yearsInBusiness}+` : '—'}
        label={t('agencies:ui.agencyDetailPage.years', 'Years')}
      />
      <Tile
        icon="star" tint="rgba(245, 158, 11, 0.05)"
        value={agency.rating && agency.rating > 0 ? agency.rating.toFixed(1) : '—'}
        label={t('agencyDetails:stats.rating')}
      />
    </div>
  );
};

export default AboutStatsRow;
