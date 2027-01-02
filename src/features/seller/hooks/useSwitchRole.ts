import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { switchRole, type SwitchRoleData } from '@/src/features/auth/api/authApi';
import type { User } from '@/types';
import { missingFor, type SellerRole } from '../domain/switchRole';

/** Changes what the account is, without leaving the page. `done` gets the role once the server has it. */
export function useSwitchRole(user: User, done: (role: SellerRole) => void) {
  const { t } = useTranslation(['seller']);
  const { dispatch } = useAppContext();
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState('');
  /** The role whose missing details are being asked. */
  const [asking, setAsking] = useState<SellerRole | null>(null);

  const save = async (role: SellerRole, details?: SwitchRoleData): Promise<void> => {
    const changed = await switchRole(role, details);
    dispatch({ type: 'UPDATE_USER', payload: changed });
    // The plan's numbers and its notices depend on the role
    window.dispatchEvent(new CustomEvent('subscriptionUpdated'));
    done(role);
  };

  const choose = async (role: SellerRole): Promise<void> => {
    setProblem('');
    if (missingFor(role, user) !== 'nothing') { setAsking(role); return; }
    setIsSaving(true);
    try {
      await save(role);
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : t('seller:switchRole.failed', 'Your role could not be changed. Please try again.'));
      setIsSaving(false);
    }
  };

  /** What it throws is shown in the form that asked. */
  const submitDetails = async (details: SwitchRoleData): Promise<void> => { if (asking) await save(asking, details); };

  return { asking, isSaving, problem, choose, submitDetails, stopAsking: () => setAsking(null), clearProblem: () => setProblem('') };
}
