import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';
import { changeEmail } from '@/src/features/auth';
import { updateAgentProfile } from '@/src/features/agents';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import {
  agentFormFromSaved, agentFormFromUser, agentFormWithRecord, agentProfilePayload, basicProfilePayload,
  userWithAgentReply, userWithRecord, type AgentForm,
} from '../../domain/agentProfileForm';
import { useAgentRecord } from './useAgentRecord';
import { useSavedFlash } from './useSavedFlash';

/**
 * The profile form: the user's fields and an agent's professional ones, kept
 * in step with the signed-in user and the agent's record, and saved together.
 * A changed email is sent on its own and signs the user out.
 */
export function useProfileForm(user: User, onLogout: () => void) {
  const { t } = useTranslation(['account']);
  const { updateUser } = useAppContext();
  const { confirm } = useConfirmation();
  const [formData, setFormData] = useState<User>(user);
  const [agentForm, setAgentForm] = useState<AgentForm>(() => ({ ...agentFormFromUser(user), yearsOfExperience: user.yearsOfExperience ?? '' }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const savedFlash = useSavedFlash();
  // The address is how the account is recovered, so changing it takes the password.
  const needsPasswordForEmail = user.hasPassword === true;
  const [emailPassword, setEmailPasswordValue] = useState('');
  const [emailPasswordError, setEmailPasswordError] = useState<string | null>(null);
  const setEmailPassword = (value: string) => { setEmailPasswordValue(value); setEmailPasswordError(null); };

  // A new signed-in user (a save elsewhere, a role switch) refills the form.
  const [shownUser, setShownUser] = useState(user);
  if (user !== shownUser) {
    setShownUser(user);
    setFormData(user);
    setAgentForm(prev => agentFormFromUser(user, prev));
  }

  // The agent's record, each time it arrives.
  const record = useAgentRecord(user);
  const [recordAt, setRecordAt] = useState(0);
  if (record.data && record.dataUpdatedAt !== recordAt) {
    const agent = record.data;
    setRecordAt(record.dataUpdatedAt);
    setAgentForm(prev => agentFormWithRecord(prev, agent));
    setFormData(prev => userWithRecord(prev, agent));
  }

  const changeEmailAndLeave = async () => {
    if (needsPasswordForEmail && !emailPassword) {
      setEmailPasswordError(t('security.enterPasswordToConfirm', 'Enter your password to confirm'));
      return;
    }
    const confirmed = await confirm({
      title: t('profile.emailChangeTitle', 'Change Email Address?'),
      message: t('profile.emailChangeConfirm', 'Changing your email to "{{email}}" will require you to verify the new address. You will be logged out and need to verify before logging back in.').replace('{{email}}', formData.email),
      confirmLabel: t('profile.emailChangeButton', 'Change Email & Logout'),
    });
    if (!confirmed) return;
    setSaving(true);
    try {
      await changeEmail(formData.email, emailPassword || undefined);
      onLogout();
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Failed to change email';
      if (needsPasswordForEmail) setEmailPasswordError(reason);
      else setError(reason);
      setSaving(false);
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    const sent = agentProfilePayload(agentForm);
    try {
      setFormData({ ...formData, ...sent, city: agentForm.city, country: agentForm.country });
      const savedUser = await updateUser(basicProfilePayload(formData, agentForm));
      let finalUser: User = { ...savedUser, ...sent };
      if (formData.role === 'agent') {
        try {
          finalUser = userWithAgentReply(savedUser, sent, await updateAgentProfile(sent));
        } catch {
          // The user's own fields were saved; the agent fields keep what was typed.
        }
      }
      setFormData(finalUser);
      setAgentForm(prev => agentFormFromSaved(prev, finalUser));
      savedFlash.flash();
    } catch {
      setFormData(user);
      setAgentForm(agentFormFromUser(user));
      setError(t('account:ui.myAccountPage.failedToSaveChangesPlease', 'Failed to save changes. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    void (formData.email !== user.email ? changeEmailAndLeave() : saveProfile());
  };

  return {
    formData, setFormData, agentForm, setAgentForm, saving, setSaving, error, setError,
    saved: savedFlash.saved, flash: savedFlash.flash, save,
    needsPasswordForEmail, emailPassword, setEmailPassword, emailPasswordError,
  };
}

export type ProfileForm = ReturnType<typeof useProfileForm>;
