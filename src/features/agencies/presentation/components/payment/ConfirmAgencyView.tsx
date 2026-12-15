import React from 'react';
import { useTranslation } from 'react-i18next';
import Footer from '@/components/shared/Footer';
import { ArrowLeftIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PendingAgencyData } from '../../../domain/agencyCheckout';
import PendingAgencyPreview from './PendingAgencyPreview';

interface Props {
  agency: PendingAgencyData;
  error: string;
  successMessage: string;
  busy: boolean;
  onBack: () => void;
  onCreate: () => void;
}

/** Enterprise already active: review the agency and create it without paying again. */
const ConfirmAgencyView: React.FC<Props> = ({ agency, error, successMessage, busy, onBack, onCreate }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 50%, #eef2ff 100%)' }}>
      {/* Header */}
      <div
        className="relative overflow-hidden py-12 sm:py-16 landscape:py-6"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #312e81 100%)' }}
      >
        <div
          className="absolute rounded-full blur-3xl animate-pulse"
          style={{ top: 40, left: '10%', width: 288, height: 288, background: 'rgba(245,158,11,0.18)' }}
        />
        <div
          className="absolute rounded-full blur-3xl animate-pulse"
          style={{ bottom: 40, right: '10%', width: 384, height: 384, background: 'rgba(249,115,22,0.15)', animationDelay: '1s' }}
        />
        <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 mb-6 transition-colors"
            style={{ color: 'rgba(255,255,255,0.7)' }}
          >
            <ArrowLeftIcon className="w-5 h-5" />
            <span>{t('payment.backToDetails', 'Back to Agency Details')}</span>
          </button>
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl"
            style={{ background: 'rgba(255,255,255,0.95)' }}
          >
            <SoftIcon name="building" className="w-16 h-16" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-4 landscape:text-2xl">
            {t('confirm.title', 'Create Your Agency')}
          </h1>
          <p className="text-lg" style={{ color: 'rgba(255,255,255,0.7)' }}>
            {t('confirm.subtitle', 'Your Enterprise subscription is active. Review the details and confirm.')}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {successMessage ? (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center border border-neutral-100">
            <SoftIcon name="check" className="w-16 h-16 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-neutral-800 mb-2">{t('agencies:ui.agencyPaymentPage.agencyCreated', 'Agency Created!')}</h2>
            <p className="text-neutral-600 mb-6">{successMessage}</p>
            <p className="text-sm text-neutral-500">{t('agencies:ui.agencyPaymentPage.redirectingToAgenciesPage', 'Redirecting to agencies page...')}</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
            <h2 className="text-xl font-bold text-neutral-800 mb-6">
              {t('confirm.reviewDetails', 'Review Agency Details')}
            </h2>

            <PendingAgencyPreview agency={agency} />
            {/* Enterprise benefits reminder */}
            <div className="rounded-xl p-4 mb-6 border border-slate-700" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
              <p className="text-amber-400 font-semibold text-sm mb-2">{t('agencies:ui.agencyPaymentPage.enterprisePlanActive', '✓ Enterprise Plan Active')}</p>
              <ul className="text-slate-300 text-sm space-y-1">
                <li>{t('agencies:ui.agencyPaymentPage.n5AgentRegistrationCodesWill', '• 5 agent registration codes will be emailed to you')}</li>
                <li>{t('agencies:ui.agencyPaymentPage.monthlyListingPromotionCouponsIncluded', '• Monthly listing promotion coupons included')}</li>
                <li>{t('agencies:ui.agencyPaymentPage.n7DayFeaturedAgencyTrial', '• 7-day featured agency trial starts immediately')}</li>
              </ul>
            </div>

            {/* Error display */}
            {error && (
              <div role="alert" className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onBack}
                className="flex-1 px-6 py-3 border border-neutral-300 text-neutral-700 rounded-xl hover:bg-neutral-50 font-medium transition-colors"
              >
                {t('common:back', 'Back')}
              </button>
              <button
                type="button"
                onClick={onCreate}
                disabled={busy}
                className="flex-1 px-6 py-3 text-white rounded-xl font-semibold transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)' }}
              >
                {busy ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Creating...
                  </span>
                ) : t('confirm.createAgency', 'Create My Agency')}
              </button>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default ConfirmAgencyView;
