import { dateLocale } from '@/src/shared/utils/dateText';
import React, { useCallback } from 'react';
import PaymentWindow from '@/components/shared/PaymentWindow';
import { useAppContext } from '@/context/AppContext';
import { hasUserDismissedWarning, markWarningDismissed } from '../../data/expiryWarningStorage';
import type { ExpiryCheckResult } from '../../domain/subscriptionTypes';
import { useReactivation } from './useReactivation';
import ExpiringSoonDialog from './ExpiringSoonDialog';
import ExpiredDialog from './ExpiredDialog';

interface Props {
  expiryInfo: ExpiryCheckResult;
  /** Which showing of the expired dialog is due, or null (owned by the App-level hook). */
  expiredPhase: 1 | 2 | 3 | null;
  onDismissWarning: () => void;
  /** The countdown ran out: ask the server again, which brings up the "expired" dialog. */
  onReachedZero: () => void;
  /** "Maybe later", or "Reactivate Plan" before any payment. */
  onDismissExpired: () => void;
  /** "No thanks" on the last showing. */
  onDismissExpiredFinal: () => void;
  /** The plan was renewed or paid for. */
  onPaymentSuccess: () => void;
}

const EXPIRY_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };

/** The "expiring soon" warning and the "expired" dialog, with the renewal checkout behind them. */
const SubscriptionExpiryModals: React.FC<Props> = ({
  expiryInfo, expiredPhase, onDismissWarning, onReachedZero, onDismissExpired, onDismissExpiredFinal, onPaymentSuccess,
}) => {
  const { state } = useAppContext();
  const { isExpired, expirationDate } = expiryInfo;
  // Only the "expired" dialog counts how often it was closed
  const leaveExpired = useCallback(() => { if (isExpired) onDismissExpired(); }, [isExpired, onDismissExpired]);
  const paid = useCallback(() => {
    // The date it warned about no longer counts
    markWarningDismissed(expirationDate);
    onPaymentSuccess();
  }, [expirationDate, onPaymentSuccess]);
  const reactivation = useReactivation(expiryInfo.productId, leaveExpired, paid);
  const user = state.currentUser;
  const userRole: 'buyer' | 'private_seller' | 'agent' =
    user?.role === 'agent' ? 'agent' : user?.role === 'buyer' ? 'buyer' : 'private_seller';

  if (!expiryInfo.hasSubscription) return null;

  // Both dialogs lie above the checkout, so they make way while it is open
  const isPaying = reactivation.showPaymentWindow;
  const showExpiringSoon = !isPaying && expiryInfo.isExpiringSoon && !isExpired && !hasUserDismissedWarning(expirationDate);
  const showExpired = !isPaying && isExpired && expiredPhase !== null;
  const expiryStr = new Date(expirationDate).toLocaleString(dateLocale(), EXPIRY_FORMAT);
  const dismissWarning = () => {
    markWarningDismissed(expirationDate);
    onDismissWarning();
  };
  const { productInfo } = reactivation;

  return (
    <>
      {showExpiringSoon && !showExpired && (
        <ExpiringSoonDialog
          expiryInfo={expiryInfo}
          expiryStr={expiryStr}
          loadingProduct={reactivation.loadingProduct}
          onDismiss={dismissWarning}
          onRenew={reactivation.handleReactivate}
          onReachedZero={onReachedZero}
        />
      )}
      {showExpired && (
        <ExpiredDialog
          expiryInfo={expiryInfo}
          expiryStr={expiryStr}
          memberId={user?.agencyId ? user.id : undefined}
          isFinalPhase={expiredPhase === 3}
          loadingProduct={reactivation.loadingProduct}
          onDismiss={onDismissExpired}
          onDismissFinal={onDismissExpiredFinal}
          onReactivate={reactivation.handleReactivate}
        />
      )}
      {productInfo && (
        <PaymentWindow
          isOpen={reactivation.showPaymentWindow}
          onClose={reactivation.closePaymentWindow}
          planName={productInfo.name}
          planPrice={productInfo.price}
          planInterval={productInfo.interval}
          userRole={userRole}
          userEmail={user?.email}
          productId={productInfo.productId}
          onSuccess={reactivation.handlePaymentSuccess}
          onError={reactivation.closePaymentWindow}
        />
      )}
    </>
  );
};

export default SubscriptionExpiryModals;
