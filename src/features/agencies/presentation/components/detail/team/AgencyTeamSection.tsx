import React, { useMemo, useState } from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { isMemberAdmin } from '../../../../domain/agencyMembers';
import { isViewer, type AgencyViewer } from '../../../../domain/agencyPermissions';
import { rankBadge, rankMembers } from '../../../../domain/agencyStats';
import type { AgencyDetail, AgencyMember } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import AgencyMemberCard from './AgencyMemberCard';
import { MemberLeaveButton, MemberManageButtons } from './MemberManageButtons';

/** How many members "top performers" shows. */
const TOP = 3;

interface AgencyTeamSectionProps {
  agency: AgencyDetail;
  members: AgencyMember[];
  ownerId?: string;
  loading: boolean;
  viewer: AgencyViewer | null;
  /** The viewer owns the agency (only the owner manages members). */
  viewerIsOwner: boolean;
  removingId: string | null;
  isLeaving: boolean;
  onToggleAdmin: (memberId: string, name: string, isCurrentlyAdmin: boolean) => void;
  onRemove: (memberId: string, name: string) => void;
  onLeave: () => void;
}

/** The agency's members ranked by performance, all or the top three. */
const AgencyTeamSection: React.FC<AgencyTeamSectionProps> = props => {
  const { agency, members, ownerId, viewer, viewerIsOwner } = props;
  const t = useAgencyT();
  const [showAll, setShowAll] = useState(true);
  const ranked = useMemo(() => rankMembers(members), [members]);

  const open = (member: AgencyMember, memberId: string) => {
    window.scrollTo(0, 0);
    navigate(paths.agent(member.agentId || memberId));
  };

  const actionsFor = (member: AgencyMember, memberId: string, memberIsAdmin: boolean, memberIsOwner: boolean) => {
    if (memberIsOwner) return null;
    if (viewerIsOwner) {
      return (
        <MemberManageButtons
          isMemberAdmin={memberIsAdmin}
          removing={props.removingId === memberId}
          onToggleAdmin={() => props.onToggleAdmin(memberId, member.name, memberIsAdmin)}
          onRemove={() => props.onRemove(memberId, member.name)}
        />
      );
    }
    return isViewer(viewer, memberId) ? <MemberLeaveButton leaving={props.isLeaving} onLeave={props.onLeave} /> : null;
  };

  return (
    <div className="mb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <SoftIcon name="users" className="w-10 h-10 flex-shrink-0" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t('agencyDetails:teamMembers.title')}</h2>
            <p className="text-xs text-slate-500">{t('agencyDetails:teamMembers.rankedByPerformance', '{{count}} agents • Ranked by performance', { count: members.length })}</p>
          </div>
        </div>
        <button onClick={() => setShowAll(!showAll)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">
          <SoftIcon name="trophy" className="w-5 h-5 flex-shrink-0" />
          {showAll ? t('agencyDetails:teamMembers.showTopPerformers') : t('agencyDetails:teamMembers.showAllMembers')}
        </button>
      </div>

      {props.loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary/30 border-t-primary"></div>
            <p className="text-sm text-slate-500">{t('agencyDetails:teamMembers.loading', 'Loading team members...')}</p>
          </div>
        </div>
      ) : ranked.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(showAll ? ranked : ranked.slice(0, TOP)).map((member, index) => {
            const memberId = member.id || member._id || '';
            const memberIsAdmin = isMemberAdmin(agency.admins, memberId);
            const memberIsOwner = !!memberId && !!ownerId && String(memberId) === String(ownerId);
            return (
              <AgencyMemberCard
                key={memberId}
                member={member}
                rank={rankBadge(index)}
                isOwner={memberIsOwner}
                isAdmin={memberIsAdmin}
                country={agency.country}
                onOpen={() => open(member, memberId)}
                actions={actionsFor(member, memberId, memberIsAdmin, memberIsOwner)}
              />
            );
          })}
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl border border-slate-100 text-center shadow-sm">
          <SoftIcon name="users" className="w-16 h-16 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">{t('agencyDetails:teamMembers.noAgentsFound')}</p>
          <p className="text-sm text-slate-400 mt-1">{t('agencyDetails:teamMembers.noAgentsHelpText', 'Team members will appear here once they join')}</p>
        </div>
      )}
    </div>
  );
};

export default AgencyTeamSection;
