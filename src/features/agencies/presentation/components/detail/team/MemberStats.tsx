import React from 'react';
import { formatPrice } from '@/utils/currency';
import type { AgencyMember } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const Stat: React.FC<{ tint: string; glow: string; value: React.ReactNode; valueColor: string; label: string }> = ({ tint, glow, value, valueColor, label }) => (
  <div className={`relative overflow-hidden bg-gradient-to-br ${tint} rounded-xl p-2.5 text-center`}>
    <div className={`absolute -top-3 -right-3 w-8 h-8 ${glow} rounded-full blur-lg`} />
    <p className={`text-lg font-bold ${valueColor}`}>{value}</p>
    <p className="text-[9px] text-slate-500 font-medium uppercase tracking-wide">{label}</p>
  </div>
);

/** A member's sales value (compact, in the agency's currency), sold count and active listings. */
const MemberStats: React.FC<{ member: AgencyMember; country?: string }> = ({ member, country }) => {
  const t = useAgencyT();
  const sales = formatPrice(member.stats?.totalSalesValue || 0, country || 'Serbia').replace(/\.\d+/, '').replace(/\s/g, '');
  return (
    <div className="grid grid-cols-3 gap-2 mt-4">
      <Stat tint="from-blue-50 to-blue-100/50" glow="bg-blue-200/30" value={sales} valueColor="text-slate-800" label={t('agencyDetails:teamMembers.totalSales')} />
      <Stat tint="from-emerald-50 to-emerald-100/50" glow="bg-emerald-200/30" value={member.stats?.propertiesSold || 0} valueColor="text-emerald-600" label={t('agencyDetails:teamMembers.propertiesSold')} />
      <Stat tint="from-sky-50 to-sky-100/50" glow="bg-sky-200/30" value={member.stats?.activeListings || 0} valueColor="text-sky-600" label={t('agencyDetails:teamMembers.activeListings')} />
    </div>
  );
};

export default MemberStats;
