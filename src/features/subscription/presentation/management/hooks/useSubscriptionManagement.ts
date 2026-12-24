import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';
import { agencyOwnerProduct, buildPlans, enterpriseMaxAgents } from '../../../domain/plans';
import {
  currentProductValues, formatSubscriptionDate, isYearlyProduct, statusColor, subscriptionDetails as detailsOf, subscriptionStanding,
} from '../../../domain/subscriptionDetails';
import { upgradeOptions as upgradeOptionsOf, upgradePrice } from '../../../domain/upgrades';
import { toUpgradeCards } from '../../../domain/upgradeCards';
import { statusLabel } from '../statusLabel';
import { useSubscriptionData } from './useSubscriptionData';
import { useUserReload } from './useUserReload';
import { useAgencyTeam } from './useAgencyTeam';
import { useCopiedCode } from './useCopiedCode';
import { useSubscriptionActions } from './useSubscriptionActions';
import { useRequestMoreListings } from './useRequestMoreListings';
import { useUpgradeFlow } from './useUpgradeFlow';

/**
 * Everything the subscription tab shows and does: the plan and its derived
 * figures, the agency team, the actions on the plan, the "request more
 * listings" dialog and the upgrade flow.
 */
export function useSubscriptionManagement() {
  const { t } = useTranslation('subscription');
  const { state } = useAppContext();
  const user = state.currentUser as User;

  const data = useSubscriptionData(user?.agencyId, user?.subscription?.tier);
  const { subscription, products, fetchSubscription } = data;
  const reloadUser = useUserReload();
  const [actionError, setActionError] = useState<string | null>(null);
  const reportError = useCallback((message: string) => setActionError(message), []);

  const plans = useMemo(() => buildPlans(products), [products]);
  const agentProductFromDB = useMemo(() => products.find((p) => p.productId === 'agency_agent_yearly') || null, [products]);
  const agencyOwnerProductFromDB = useMemo(() => agencyOwnerProduct(products), [products]);
  const maxAgents = useMemo(() => enterpriseMaxAgents(products), [products]);
  const isYearlyPlan = isYearlyProduct(subscription?.productId);
  const isEnterpriseTier = user?.isEnterpriseTier;
  const subscriptionDetails = useMemo(
    () => (subscription ? detailsOf(subscription, plans, isEnterpriseTier, new Date()) : null),
    [subscription, plans, isEnterpriseTier],
  );
  const currentProduct = useMemo(
    () => (subscription ? currentProductValues(subscription, products, isEnterpriseTier) : null),
    [subscription, products, isEnterpriseTier],
  );
  const calculateUpgradePrice = useCallback((key: string) => upgradePrice(subscriptionDetails, plans, key), [subscriptionDetails, plans]);
  const primaryRole = user?.primaryRole;
  const agencyId = user?.agencyId;
  const upgradeOptions = useMemo(
    () => upgradeOptionsOf(subscriptionDetails, plans, products.length > 0, { primaryRole, agencyId }),
    [subscriptionDetails, plans, products.length, primaryRole, agencyId],
  );
  const transformedUpgradeOptions = useMemo(
    () => toUpgradeCards(upgradeOptions, products, agencyOwnerProductFromDB),
    [upgradeOptions, products, agencyOwnerProductFromDB],
  );

  const team = useAgencyTeam(user?.agencyId, data.refreshKey, maxAgents, data.bumpRefresh, reportError);
  const copy = useCopiedCode();
  const actions = useSubscriptionActions({
    subscription, fetchSubscription, bumpRefresh: data.bumpRefresh, setLoading: data.setLoading, reloadUser, setActionError,
  });
  const requestMore = useRequestMoreListings();
  const upgrade = useUpgradeFlow({ plans, calculateUpgradePrice, fetchSubscription, setActionError });

  return {
    t,
    user,
    loading: data.loading,
    subscription,
    products,
    plans,
    agentProductFromDB,
    agencyOwnerProductFromDB,
    isYearlyPlan,
    subscriptionDetails,
    currentProduct,
    calculateUpgradePrice,
    transformedUpgradeOptions,
    ...subscriptionStanding(subscription, subscriptionDetails),
    actionError,
    setActionError,
    formatDate: formatSubscriptionDate,
    getStatusColor: statusColor,
    getStatusLabel: (status?: string) => statusLabel(t, status),
    agencyTeamData: team.team,
    generatingCoupons: team.generatingCoupons,
    sendingPromotionEmail: team.sendingPromotionEmail,
    promotionEmailSent: team.promotionEmailSent,
    handleGenerateCoupons: team.generateCoupons,
    handleSendPromotionEmail: team.sendPromotionEmail,
    ...copy,
    ...actions,
    ...requestMore,
    ...upgrade,
  };
}

export type SubscriptionManagementModel = ReturnType<typeof useSubscriptionManagement>;
