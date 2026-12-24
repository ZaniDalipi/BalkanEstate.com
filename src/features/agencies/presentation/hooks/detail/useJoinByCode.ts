import { useAppContext } from '@/src/app/providers/AppContext';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { createJoinRequest, getSignedInUser, redeemAgentCoupon, verifyInvitationCode } from '../../../data/agencyApi';
import { isAgentCouponCode, normalizeJoinCode, redeemErrorMessage, userAfterCouponRedeem } from '../../../domain/agencyCoupons';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import { httpErrorCode, httpStatus, serverMessage } from '../../httpError';
import { useAgencyT } from './useAgencyT';

type Dispatch = ReturnType<typeof useAppContext>['dispatch'];
type UpdateUserPayload = Extract<Parameters<Dispatch>[0], { type: 'UPDATE_USER' }>['payload'];

/**
 * Joining the agency with a code typed into the invitation dialog. An agency
 * registration coupon joins at once with a Pro plan; an invitation code
 * (`AGY-…`) is checked and sent as a join request. Errors are thrown for the
 * dialog to show; `onAccepted` runs once the code went through (the dialog closes).
 */
export const useJoinByCode = (agency: AgencyDetail, handlers: { onAccepted: () => void; onJoined: () => Promise<void> }) => {
  const t = useAgencyT();
  const { state, dispatch } = useAppContext();
  const { success } = useNotification();

  const redeemCoupon = async (code: string) => {
    if (!tokenService.getAccessToken()?.trim()) {
      throw new Error(t('agencies:ui.agencyDetailPage.youAreNotLoggedIn', 'You are not logged in. Please log in and try again.'));
    }
    let result: Awaited<ReturnType<typeof redeemAgentCoupon>>;
    try {
      result = await redeemAgentCoupon(code);
    } catch (err) {
      if (httpStatus(err) === undefined) throw err;
      const known = redeemErrorMessage(httpErrorCode(err));
      throw new Error(known ? t(known.key, known.defaultValue) : serverMessage(err, 'Failed to redeem coupon.'));
    }
    const user = userAfterCouponRedeem(state.currentUser?.subscription, result, new Date().toISOString());
    if (user) {
      dispatch({ type: 'UPDATE_USER', payload: user as UpdateUserPayload });
      try {
        const me = await getSignedInUser();
        if (me?.user) dispatch({ type: 'UPDATE_USER', payload: me.user as UpdateUserPayload });
      } catch {
        // The session already has the new plan and agency.
      }
    }
    return result;
  };

  return async (typed: string) => {
    const code = normalizeJoinCode(typed);
    if (isAgentCouponCode(code)) {
      const result = await redeemCoupon(code);
      handlers.onAccepted();
      await success(
        t('agencies:ui.agencyDetailPage.couponRedeemed', 'Coupon Redeemed!'),
        t('agencies:ui.agencyDetailPage.joinedWithPro', { name: result.agency?.name || agency.name, defaultValue: "You've joined {{name}} with a Pro subscription!" }),
      );
      await handlers.onJoined();
      return;
    }
    const verification = await verifyInvitationCode(agency._id, code);
    if (!verification.valid) throw new Error(verification.message || 'Invalid invitation code');
    await createJoinRequest(agency._id, `Joining with invitation code: ${code}`);
    handlers.onAccepted();
    await success(
      t('messages.requestSent', 'Request Sent'),
      t('agencies:ui.agencyDetailPage.joinRequestSentSuccessfullyThe', 'Join request sent successfully! The agency admin will review your request.'),
    );
  };
};
