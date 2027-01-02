import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { validatePaymentRedirectUrl } from '@/src/shared/utils/security';
import { applyFreeAgencyPlan, createAgency, getSignedInUser, startAgencyPayment } from '../../../data/agencyApi';
import { agencyCreatedMessage, agencyForCreate, type CheckoutPlan, type PendingAgencyData } from '../../../domain/agencyCheckout';
import { clearAgencyDraft } from '../../drafts/agencyDraft';
import { errorText } from '../../httpError';
import { dialogActions } from '@/src/app/store/dialogsStore';

/**
 * Paying for the agency (to the payment provider, which creates it once paid),
 * or, with Enterprise already active, creating it at once. One request at a
 * time: a double click must not start two payments or create two agencies.
 */
export const useAgencyCheckout = (pending: PendingAgencyData | null, plan: CheckoutPlan) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { state, dispatch } = useAppContext();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const busyRef = useRef(false);

  const once = async (work: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  /** finalPrice is only what the page shows; the server works the price out again. */
  const pay = (couponCode: string | undefined, finalPrice: number) => once(async () => {
    try {
      if (finalPrice === 0 && couponCode) {
        await applyFreeAgencyPlan({ productId: plan.productId, discountCode: couponCode });
        const me = await getSignedInUser();
        if (me.user) dispatch({ type: 'SET_CURRENT_USER', payload: me.user });
        return;
      }
      const data = await startAgencyPayment({ productId: plan.productId, discountCode: couponCode, amount: finalPrice });
      if (!data.paymentUrl) {
        setError(data.message || t('payment.error', 'Failed to initiate payment'));
        return;
      }
      const validated = validatePaymentRedirectUrl(data.paymentUrl);
      if (validated) window.location.href = validated;
      else setError(t('payment:errors.redirectBlocked', 'Payment redirect was blocked for security reasons. Please try again.'));
    } catch (err) {
      setError(errorText(err, t('payment.error', 'Failed to initiate payment. Please try again.')));
    }
  });

  const createNow = () => once(async () => {
    if (!pending) return;
    setSuccessMessage('');
    try {
      const data = await createAgency(agencyForCreate(pending));
      dialogActions.setPendingAgencyData(null);
      clearAgencyDraft(state.currentUser?.id);
      // The creator gets the dashboard right away.
      try {
        const me = await getSignedInUser();
        if (me.user) dispatch({ type: 'SET_CURRENT_USER', payload: me.user });
      } catch {
        // Not critical: the agency exists.
      }
      setSuccessMessage(agencyCreatedMessage(pending.name, data.agentCoupons));
      const slug = data.agency?.slug;
      setTimeout(() => navigate(slug ? paths.agency(slug) : paths.agencyDashboard()), 2000);
    } catch (err) {
      setError(errorText(err, 'Failed to create agency. Please try again.'));
    }
  });

  return { busy, error, setError, successMessage, pay, createNow };
};
