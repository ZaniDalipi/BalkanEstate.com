import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { useNotification } from '@/src/shared/hooks/useNotification';
import type { User } from '@/src/shared/types/models';
import { redeemAgentCoupon } from '../../../data/agencyApi';
import { userAfterCouponRedeem } from '../../../domain/agencyCoupons';
import { AGENT_COUPON_FORMAT, isAgentUser, managementRedeemError } from '../../../domain/agencyManagement';
import { errorText, httpErrorCode, httpStatus, serverMessage } from '../../httpError';
import type { ManagementStatus } from './managementStatus';

type Dispatch = ReturnType<typeof useAppContext>['dispatch'];
type UpdateUserPayload = Extract<Parameters<Dispatch>[0], { type: 'UPDATE_USER' }>['payload'];

export interface RedeemedCoupon {
  agencyName: string;
  agencyId: string;
  subscription: { listingsLimit: number; expiresAt?: string };
}

/** Joining an agency at once with a registration coupon from its owner (grants Pro). */
export const useAgentCouponRedeem = (currentUser: User, status: ManagementStatus, onRedeemed: (r: RedeemedCoupon) => void) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { dispatch } = useAppContext();
  const { success } = useNotification();
  const [code, setCode] = useState('');

  const fail = (key: string, defaultValue: string) => status.setError(t(`common:ui.agencyManagementSection.${key}`, defaultValue));

  const submit = async () => {
    status.setError('');
    const typed = code.trim().toUpperCase();
    if (!typed) return fail('pleaseEnterACouponCode', 'Please enter a coupon code');
    if (!AGENT_COUPON_FORMAT.test(typed)) return fail('invalidCodeFormatExpectedAbc', 'Invalid code format. Expected: ABC-XXXXXXXX');
    if (!isAgentUser(currentUser)) {
      return fail('onlyRegisteredAgentsCanRedeem', 'Only registered agents can redeem agency coupons. Please register as an agent first.');
    }
    if (!tokenService.getAccessToken()?.trim()) return fail('youAreNotLoggedIn', 'You are not logged in. Please log in and try again.');
    try {
      status.setLoading(true);
      const result = await redeemAgentCoupon(typed).catch(err => {
        if (httpStatus(err) === undefined) throw err;
        const known = managementRedeemError(httpErrorCode(err));
        throw new Error(known ? t(known.key, known.defaultValue) : serverMessage(err, 'Failed to redeem coupon. Please try again.'));
      });
      const user = userAfterCouponRedeem(currentUser.subscription, result, new Date().toISOString());
      if (!user || !result.subscription || !result.agency) return;
      dispatch({ type: 'UPDATE_USER', payload: user as UpdateUserPayload });
      onRedeemed({ agencyName: user.agencyName, agencyId: user.agencyId, subscription: result.subscription });
      await success(
        t('agencies:management.couponRedeemedTitle', 'Coupon Redeemed!'),
        t('agencies:management.couponRedeemedMessage', "You've joined {{name}} with a Pro subscription!", { name: result.agency.name }),
      );
    } catch (err) {
      status.setError(errorText(err, 'Network error. Please check your connection and try again.'));
    } finally {
      status.setLoading(false);
    }
  };

  return { code, setCode, submit };
};
