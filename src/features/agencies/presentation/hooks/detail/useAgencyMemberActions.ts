import { useState } from 'react';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { addAgencyAdmin, leaveAgency, removeAgencyAdmin, removeAgentFromAgency } from '../../../data/agencyApi';
import { agencyAfterMemberRemoved, withAdmin, withoutMember } from '../../../domain/agencyMembers';
import type { AgencyPermissions } from '../../../domain/agencyPermissions';
import type { AgencyDetail, AgencyMember } from '../../../domain/agencyTypes';
import type { AgencyPatch } from './useAgencyPageData';
import { useAgencyT } from './useAgencyT';

const messageOf = (err: unknown, fallback: string) => (err instanceof Error && err.message) || fallback;

/** The agency without a member, before the server's copy arrives. */
export const removeMemberLocally = (agency: AgencyDetail, removedId: string, totalAgents?: number): AgencyDetail => ({
  ...agencyAfterMemberRemoved(agency, removedId, totalAgents),
  agents: withoutMember((agency.agents ?? []) as AgencyMember[], removedId) as AgencyDetail['agents'],
});

interface MemberActionsInput {
  agency: AgencyDetail;
  perms: Pick<AgencyPermissions, 'isOwner' | 'isAdmin'>;
  patch: AgencyPatch;
  refresh: () => Promise<void>;
  /** Leaving: the session drops the agency (the page then reloads the site). */
  onLeft: (result: Awaited<ReturnType<typeof leaveAgency>>) => void;
}

/** Making members admins, removing them (after confirming) and leaving the agency. */
export const useAgencyMemberActions = ({ agency, perms, patch, refresh, onLeft }: MemberActionsInput) => {
  const t = useAgencyT();
  const { confirm } = useConfirmation();
  const { success, error, warning } = useNotification();
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  const toggleAdmin = async (memberId: string, name: string, isCurrentlyAdmin: boolean) => {
    if (!perms.isOwner) {
      await warning(t('messages.accessDenied', 'Access Denied'), t('messages.onlyOwnerCanManage'));
      return;
    }
    const action = isCurrentlyAdmin ? t('confirmations.removeAdminRights') : t('confirmations.makeAdminRights');
    const confirmed = await confirm({
      title: isCurrentlyAdmin ? t('confirmations.removeAdminTitle', 'Remove Admin') : t('confirmations.makeAdminTitle', 'Make Admin'),
      message: t('confirmations.toggleAdmin', { action, name }),
      confirmLabel: isCurrentlyAdmin ? t('confirmations.removeButton', 'Remove') : t('confirmations.makeAdminButton', 'Make Admin'),
      cancelLabel: t('confirmations.cancelButton', 'Cancel'),
      type: isCurrentlyAdmin ? 'warning' : 'info',
    });
    if (!confirmed) return;
    try {
      await (isCurrentlyAdmin ? removeAgencyAdmin : addAgencyAdmin)(agency._id, memberId);
      patch(a => ({ ...a, admins: withAdmin(a.admins, memberId, !isCurrentlyAdmin) }));
      if (isCurrentlyAdmin) await success(t('messages.adminRemovedTitle', 'Admin Removed'), t('messages.adminRemoved', { name }));
      else await success(t('messages.adminAddedTitle', 'Admin Added'), t('messages.adminAdded', { name }));
    } catch (err) {
      await error(t('messages.errorTitle', 'Error'), messageOf(err, t('messages.onlyOwnerCanManage')));
    }
  };

  const remove = async (memberId: string, name: string) => {
    if (!perms.isAdmin) {
      await warning(t('messages.accessDenied', 'Access Denied'), t('messages.onlyAdminCanRemove'));
      return;
    }
    const confirmed = await confirm({
      title: t('confirmations.removeAgentTitle', 'Remove Agent'),
      message: t('confirmations.removeAgent', { name, agency: agency.name }) + '\n\n' + t('confirmations.removeAgentDetails'),
      confirmLabel: t('confirmations.removeButton', 'Remove'),
      cancelLabel: t('confirmations.cancelButton', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;
    setRemovingId(memberId);
    try {
      await removeAgentFromAgency(agency._id, memberId);
      patch(a => removeMemberLocally(a, memberId));
      await success(t('messages.agentRemovedTitle', 'Agent Removed'), t('messages.agentRemoved', { name }));
      void refresh();
    } catch (err) {
      await error(t('messages.errorTitle', 'Error'), messageOf(err, t('messages.onlyAdminCanRemove')));
    } finally {
      setRemovingId(null);
    }
  };

  const leave = async () => {
    const confirmed = await confirm({
      title: t('confirmations.leaveAgencyTitle', 'Leave Agency'),
      message: t('confirmations.leaveAgency', { agency: agency.name }) + '\n\n' + t('confirmations.leaveAgencyDetails'),
      confirmLabel: t('confirmations.leaveButton', 'Leave'),
      cancelLabel: t('confirmations.cancelButton', 'Cancel'),
      type: 'warning',
    });
    if (!confirmed) return;
    setIsLeaving(true);
    try {
      const result = await leaveAgency();
      onLeft(result);
      if (result.subscriptionRevoked) window.dispatchEvent(new Event('subscriptionRevoked'));
      await success(t('messages.leftAgencyTitle', 'Left Agency'), result.message || t('messages.leftAgency', { agency: agency.name }));
      window.location.href = '/';
    } catch (err) {
      await error(t('messages.errorTitle', 'Error'), messageOf(err, t('messages.leftAgency', { agency: agency.name })));
    } finally {
      setIsLeaving(false);
    }
  };

  return { toggleAdmin, remove, leave, removingId, isLeaving };
};
