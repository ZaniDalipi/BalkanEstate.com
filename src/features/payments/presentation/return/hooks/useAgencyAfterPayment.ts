import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { clearAgencyDraft, createAgency } from '@/src/features/agencies';
import { fetchCurrentUser } from '@/src/features/auth';
import { availableTeamCoupons, type TeamCoupon } from '../../../domain/paymentReturn';
import { dialogActions, useDialogs } from '@/src/app/store/dialogsStore';

export interface CreatedAgency {
  id?: string;
  _id?: string;
  slug?: string;
  name?: string;
}

/**
 * After an Enterprise or agency payment: creates the agency the user filled in before
 * paying, shows its team codes and refreshes the user so the dashboard opens at once.
 * A failure does not undo the payment: the user finishes the setup from the account page.
 */
export function useAgencyAfterPayment() {
  const { t } = useTranslation(['payment']);
  const { state, dispatch } = useAppContext();
  const pendingAgencyData = useDialogs((d) => d.pendingAgencyData);
  const [creatingAgency, setCreatingAgency] = useState(false);
  const [agencyCreated, setAgencyCreated] = useState(false);
  const [agency, setAgency] = useState<CreatedAgency | null>(null);
  const [agentCoupons, setAgentCoupons] = useState<TeamCoupon[]>([]);

  const refreshUser = async () => {
    try {
      const response = await fetchCurrentUser();
      if (response?.user) dispatch({ type: 'SET_CURRENT_USER', payload: response.user });
    } catch {
      // Not critical: the user can reload.
    }
  };

  const createPendingAgency = async () => {
    const agencyData = pendingAgencyData;
    if (!agencyData || creatingAgency || agencyCreated) return;
    setCreatingAgency(true);
    try {
      const result = await createAgency(agencyData);
      if (result && (result.agency || result._id || result.id)) {
        setAgencyCreated(true);
        setAgency(result.agency ?? null);
        setAgentCoupons(availableTeamCoupons((result.agency as { agentCoupons?: unknown } | undefined)?.agentCoupons));
        dialogActions.setPendingAgencyData(null);
        clearAgencyDraft(state.currentUser?.id);
        await refreshUser();
        dialogActions.showAlert({
            type: 'success',
            title: t('payment:ui.paymentSuccess.agencyCreated', 'Agency Created!'),
            message: `Your agency "${agencyData.name}" has been created successfully.`,
          });
      }
    } catch {
      dialogActions.showAlert({
          type: 'warning',
          title: t('payment:ui.paymentSuccess.agencySetupPending', 'Agency Setup Pending'),
          message: t('payment:ui.paymentSuccess.paymentSuccessfulPleaseCompleteYour', 'Payment successful! Please complete your agency setup from your account page.'),
        });
    } finally {
      setCreatingAgency(false);
    }
  };

  return { hasPendingAgency: Boolean(pendingAgencyData), creatingAgency, agencyCreated, agency, agentCoupons, createPendingAgency, refreshUser };
}

export type AgencyAfterPayment = ReturnType<typeof useAgencyAfterPayment>;
