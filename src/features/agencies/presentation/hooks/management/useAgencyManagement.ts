import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '@/src/shared/types/models';
import { currentAgencyStatus } from '../../../domain/agencyManagement';
import { useAgencyOptions } from './useAgencyOptions';
import { useAgentCouponRedeem, type RedeemedCoupon } from './useAgentCouponRedeem';
import { useInvitationJoin } from './useInvitationJoin';
import { useLeaveAgencyAction } from './useLeaveAgencyAction';
import { useMyJoinRequests } from './useMyJoinRequests';

export type JoinMethod = 'invitation' | 'coupon';

/**
 * The "Current agency" section of an agent's account: their agency, pending
 * join requests, and the form to join (invitation code or agency coupon),
 * switch or leave. `onAgencyChange` lets the account page reload the user.
 */
export const useAgencyManagement = (currentUser: User, onAgencyChange: () => void) => {
  const { t } = useTranslation(['agencies', 'common']);
  const [showForm, setShowForm] = useState(false);
  const [joinMethod, setJoinMethodState] = useState<JoinMethod>('invitation');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [justJoined, setJustJoined] = useState<{ name: string; id: string } | null>(null);
  const [redeemed, setRedeemed] = useState<RedeemedCoupon | null>(null);
  const status = { setError, setLoading };

  const requests = useMyJoinRequests();
  const options = useAgencyOptions(showForm);
  const invitation = useInvitationJoin({
    agencies: options.agencies,
    status,
    onSent: (agency, message) => {
      requests.addPending({ _id: `temp_${Date.now()}`, agencyId: agency ?? null, status: 'pending', requestedAt: new Date().toISOString(), message });
      setShowForm(false);
    },
    onDone: async () => {
      await requests.refresh();
      onAgencyChange();
    },
  });
  const coupon = useAgentCouponRedeem(currentUser, status, result => {
    setJustJoined({ name: result.agencyName, id: result.agencyId });
    setRedeemed(result);
    onAgencyChange();
  });
  const leave = useLeaveAgencyAction(currentUser, status, onAgencyChange);

  // The pending list is reloaded whenever the form opens or closes.
  const toggleForm = (open: boolean) => {
    setShowForm(open);
    void requests.refresh();
  };
  const cancel = () => {
    toggleForm(false);
    invitation.reset();
    coupon.setCode('');
    setError('');
    setJoinMethodState('invitation');
    setRedeemed(null);
  };
  const setJoinMethod = (method: JoinMethod) => {
    setJoinMethodState(method);
    setError('');
  };

  const current = currentAgencyStatus(currentUser.agencyName, justJoined?.name, t('agencies:badge.independentAgent', 'Independent Agent'));
  const loadError = options.failed ? t('agencies:management.loadingAgencies', 'Failed to load agencies. Please try again.') : '';

  return {
    current,
    pending: requests.pending,
    showForm,
    openForm: () => toggleForm(true),
    cancel,
    joinMethod,
    setJoinMethod,
    error: error || loadError,
    clearError: () => setError(''),
    loading,
    redeemed,
    options,
    invitation,
    coupon,
    leave,
  };
};

export type AgencyManagement = ReturnType<typeof useAgencyManagement>;
