import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** Ask the team for more listings, with an optional message. */
const RequestMoreDialog: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { requestSuccess, requestMessage, setRequestMessage, requestError, sendingRequest, handleRequestMoreListings, closeRequestMore } = m;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <SoftIcon name="envelope" className="w-10 h-10 flex-shrink-0" />
          <h3 className="text-lg font-bold text-neutral-900">{t('subscription:ui.subscriptionManagement.requestMoreListings2', 'Request More Listings')}</h3>
        </div>

        <p className="text-sm text-neutral-600 mb-4">
          {t('subscription:ui.subscriptionManagement.youReApproachingYourMonthly', 'You\'re approaching your monthly listing limit. Let us know if you\'d like to increase it, and our team will review your request.')}
        </p>

        {requestSuccess ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <p className="text-sm font-medium text-green-800">{t('subscription:ui.subscriptionManagement.requestSentSuccessfully', '✓ Request sent successfully!')}</p>
            <p className="text-xs text-green-700 mt-1">{t('subscription:ui.subscriptionManagement.ourTeamWillReviewYour', 'Our team will review your request and contact you soon.')}</p>
          </div>
        ) : (
          <>
            <textarea
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              placeholder={t('subscription:ui.subscriptionManagement.tellUsWhyYouNeed', 'Tell us why you need more listings... (optional)')}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={4}
            />

            {requestError && (
              <p className="text-xs text-red-600 mt-2">{requestError}</p>
            )}

            <div className="flex gap-2 mt-4">
              <button
                onClick={handleRequestMoreListings}
                disabled={sendingRequest}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium text-sm transition-colors"
              >
                {sendingRequest ? 'Sending...' : t('subscription:ui.subscriptionManagement.sendRequest', 'Send Request')}
              </button>
              <button
                onClick={closeRequestMore}
                disabled={sendingRequest}
                className="flex-1 px-4 py-2 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 disabled:opacity-50 font-medium text-sm transition-colors"
              >
                {t('subscription:ui.subscriptionManagement.cancel', 'Cancel')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RequestMoreDialog;
