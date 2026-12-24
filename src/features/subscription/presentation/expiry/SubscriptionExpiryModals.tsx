import React from 'react';
import PaymentWindow from '@/src/features/payments/PaymentWindow.lazy';
import { useAppContext } from '@/src/app/providers/AppContext';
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
  expiryInfo, expiredPhase, onDismissWarning, onDismissExpired, onDismissExpiredFinal, onPaymentSuccess,
}) => {
  const { state } = useAppContext();
  const reactivation = useReactivation(expiryInfo.productId, onDismissExpired, onPaymentSuccess);
  const user = state.currentUser;
  const userRole: 'buyer' | 'private_seller' | 'agent' =
    user?.role === 'agent' ? 'agent' : user?.role === 'buyer' ? 'buyer' : 'private_seller';

  if (!expiryInfo.hasSubscription) return null;

  const showExpiringSoon = expiryInfo.isExpiringSoon && !expiryInfo.isExpired && !hasUserDismissedWarning(expiryInfo.expirationDate);
  const showExpired = expiryInfo.isExpired && expiredPhase !== null;
  const expiryStr = new Date(expiryInfo.expirationDate).toLocaleString(undefined, EXPIRY_FORMAT);
  const dismissWarning = () => {
    markWarningDismissed(expiryInfo.expirationDate);
    onDismissWarning();
  };
  const { productInfo } = reactivation;

  return (
    <>
      {showExpiringSoon && !showExpired && (
        <ExpiringSoonDialog
          expiryInfo={expiryInfo}
          expiryStr={expiryStr}
          hoursLeft={Math.max(0, Math.ceil(expiryInfo.hoursUntilExpiry))}
          loadingProduct={reactivation.loadingProduct}
          onDismiss={dismissWarning}
          onRenew={reactivation.handleReactivate}
        />
      )}
      {showExpired && (
        <ExpiredDialog
          expiryInfo={expiryInfo}
          expiryStr={expiryStr}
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
