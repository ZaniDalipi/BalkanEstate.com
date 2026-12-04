import React from 'react';
import { ChevronRightIcon } from '@/constants';
import UserAvatar from '@/components/shared/UserAvatar';
import { SoftIcon } from '@/src/shared/illustrations';
import type { RankBadge } from '../../../../domain/agencyStats';
import type { AgencyMember } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import MemberStats from './MemberStats';

interface AgencyMemberCardProps {
  member: AgencyMember;
  rank: RankBadge;
  isOwner: boolean;
  isAdmin: boolean;
  /** The agency's country: sales are shown in its currency. */
  country?: string;
  onOpen: () => void;
  /** The owner's or the member's own buttons, if any. */
  actions: React.ReactNode;
}

const RoleBadge: React.FC<{ tone: string; icon: 'crown' | 'shield'; label: string }> = ({ tone, icon, label }) => (
  <span className={`px-2 py-0.5 bg-gradient-to-r ${tone} text-white text-[10px] font-bold rounded-md flex items-center gap-0.5`}>
    <SoftIcon name={icon} className="w-3.5 h-3.5 flex-shrink-0" />
    {label}
  </span>
);

/** A team member: photo with rank, role, location, figures and contact; opens their profile. */
const AgencyMemberCard: React.FC<AgencyMemberCardProps> = ({ member, rank, isOwner, isAdmin, country, onOpen, actions }) => {
  const t = useAgencyT();
  const rating = member.stats?.rating;
  return (
    <div onClick={onOpen} className="group relative bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden border border-slate-100 hover:border-primary/30 active:scale-[0.98]">
      <div className={`h-1 bg-gradient-to-r ${rank.color}`} />
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="relative flex-shrink-0">
            <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-white shadow-md group-hover:shadow-lg transition-shadow">
              <UserAvatar src={member.avatarUrl} alt={member.name} gender={member.gender} seed={member.agentId || member._id || member.name} avatarOptions={member.avatarOptions} className="w-full h-full object-cover" />
            </div>
            <div className={`absolute -top-2 -left-2 px-2 py-0.5 bg-gradient-to-r ${rank.color} text-white text-[10px] font-bold rounded-lg shadow-md flex items-center gap-1`}>
              {rank.icon && <SoftIcon name={rank.icon} className="w-4 h-4 flex-shrink-0" />}
              <span>{rank.text}</span>
            </div>
            {rating != null && rating >= 4.0 && (
              <div className="absolute -bottom-1.5 -right-1.5 bg-amber-500 text-white px-1.5 py-0.5 rounded-md text-[10px] font-bold shadow flex items-center gap-0.5">
                <SoftIcon name="star" className="w-3.5 h-3.5 flex-shrink-0" />
                {rating.toFixed(1)}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <h3 className="text-base font-bold text-slate-900 group-hover:text-primary transition-colors truncate">{member.name}</h3>
              {isOwner && <RoleBadge tone="from-purple-500 to-purple-600" icon="crown" label={t('agencyDetails:teamMembers.owner')} />}
              {isAdmin && !isOwner && <RoleBadge tone="from-sky-500 to-blue-600" icon="shield" label={t('agencyDetails:teamMembers.admin')} />}
            </div>
            {(member.city || member.country) && (
              <div className="flex items-center gap-1 text-slate-500 mb-1">
                <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                <span className="text-xs">{[member.city, member.country].filter(Boolean).join(', ')}</span>
              </div>
            )}
            {member.licenseNumber && (
              <p className="text-[11px] text-slate-400 mb-2">{t('agencyDetails:teamMembers.license')}: {member.licenseNumber}</p>
            )}
          </div>
          <ChevronRightIcon className="w-5 h-5 text-slate-300 group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0" />
        </div>

        <MemberStats member={member} country={country} />

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          {member.phone && (
            <a
              href={`tel:${member.phone}`}
              onClick={e => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-xs text-slate-600 hover:bg-primary hover:text-white transition-all"
            >
              <SoftIcon name="phone" className="w-4 h-4 flex-shrink-0" />
              {member.phone}
            </a>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
};

export default AgencyMemberCard;
