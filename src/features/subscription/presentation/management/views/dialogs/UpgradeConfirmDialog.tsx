import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** Confirm the upgrade: the price, the credit and the total due. */
const UpgradeConfirmDialog: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { selectedUpgrade, plans, calculateUpgradePrice, setShowUpgradeModal, handleConfirmUpgrade } = m;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <h3 className="text-xl font-bold text-neutral-800 mb-4">{t('management.confirmUpgrade', 'Confirm Upgrade')}</h3>
        {(() => {
          const plan = plans[selectedUpgrade];
          const pricing = calculateUpgradePrice(selectedUpgrade);
          if (!plan) return null;
          return (
            <>
              <div className="bg-neutral-50 rounded-xl p-4 mb-4">
                <p className="text-sm text-neutral-600 mb-2">{t('management.upgradingTo', 'Upgrading to:')}</p>
                <p className="text-lg font-bold text-neutral-800">{plan.name}</p>
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-neutral-600">{t('management.originalPrice', 'Original Price')}</span>
                    <span className="font-medium">€{pricing.originalPrice}</span>
                  </div>
                  {pricing.discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>{t('management.proRatedCredit', 'Pro-rated Credit')}</span>
                      <span className="font-medium">-€{pricing.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold pt-2 border-t border-neutral-200">
                    <span>{t('management.totalDue', 'Total Due')}</span>
                    <span className="text-primary">€{pricing.finalPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              {pricing.discount > 0 && (
                <p className="text-sm text-green-600 mb-4">{pricing.savings}</p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1 py-2.5 rounded-lg font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 transition-colors"
                >
                  {t('common:cancel', 'Cancel')}
                </button>
                <button
                  onClick={handleConfirmUpgrade}
                  className="flex-1 py-2.5 rounded-lg font-bold text-white bg-primary hover:bg-primary-dark transition-colors"
                >
                  {t('management.payAmount', { price: pricing.finalPrice.toFixed(2), defaultValue: 'Pay €{{price}}' })}
                </button>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
};

export default UpgradeConfirmDialog;
