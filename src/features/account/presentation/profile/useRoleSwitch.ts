import { useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';
import { updateAgentProfile } from '@/src/features/agents';
import { switchRole, type SwitchRoleData } from '@/src/features/auth';
import { UserRole } from '@/src/shared/types';
import type { Role } from '../../domain/accountUser';
import { agentProfilePayload, basicProfilePayload, userWithAgentReply } from '../../domain/agentProfileForm';
import { roleSwitchNeeds } from '../../domain/roles';
import type { ProfileForm } from './useProfileForm';

const USER_ROLE: Record<Role, UserRole> = {
  buyer: UserRole.BUYER, private_seller: UserRole.PRIVATE_SELLER, agent: UserRole.AGENT,
  admin: UserRole.ADMIN, super_admin: UserRole.SUPER_ADMIN,
};
const reason = (err: unknown) => (err instanceof Error ? err.message : 'Failed to switch role');

/**
 * Switching role: straight away when nothing is missing, else through the
 * licence dialog (a licence for a first-time agent, a phone for sellers and
 * agents), which also saves the profile and, for agents, the agent fields.
 */
export function useRoleSwitch(user: User, form: ProfileForm) {
  const { dispatch, updateUser } = useAppContext();
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { formData, agentForm, setFormData, setAgentForm, setSaving, setError, flash } = form;

  const change = async (role: Role) => {
    setError('');
    if (roleSwitchNeeds(user, role)) {
      setPendingRole(role);
      setDialogOpen(true);
      return;
    }
    try {
      setSaving(true);
      const updated = await switchRole(USER_ROLE[role]);
      dispatch({ type: 'UPDATE_USER', payload: updated });
      setFormData(updated);
      flash();
    } catch (err) {
      setError(reason(err));
    } finally {
      setSaving(false);
    }
  };

  /** The dialog's answer. Rejects with the reason so the dialog can show it too. */
  const submitDialog = async (data: SwitchRoleData) => {
    setSaving(true);
    setError('');
    try {
      const role: Role = pendingRole || formData.role;
      const updated: User = await switchRole(USER_ROLE[role], data);
      const basic = basicProfilePayload(formData, agentForm, data.phone || formData.phone);
      let finalUser = updated;
      try {
        const savedUser = await updateUser(basic);
        finalUser = { ...savedUser, ...updated, phone: basic.phone || updated.phone };
      } catch {
        // The role switched; the profile fields stay as they were.
      }
      const languages = data.languages?.length ? data.languages : agentForm.languages;
      if (role === 'agent') {
        const sent = agentProfilePayload(agentForm, languages);
        try {
          finalUser = userWithAgentReply(finalUser, sent, await updateAgentProfile(sent));
        } catch {
          finalUser = { ...finalUser, languages };
        }
      }
      setAgentForm(prev => ({ ...prev, languages: finalUser.languages || languages }));
      dispatch({ type: 'UPDATE_USER', payload: finalUser });
      setFormData(finalUser);
      setDialogOpen(false);
      setPendingRole(null);
      flash();
    } catch (err) {
      setError(reason(err));
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const closeDialog = () => { setDialogOpen(false); setPendingRole(null); };

  return { pendingRole, dialogOpen, change: (role: Role) => void change(role), submitDialog, closeDialog };
}
