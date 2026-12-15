import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { usePaymentReturn } from '../hooks/usePaymentReturn';
import VerifyingCard from '../components/VerifyingCard';
import VerificationFailedCard from '../components/VerificationFailedCard';
import PaymentDetailsCard from '../components/PaymentDetailsCard';
import AgencyCreatedCard from '../components/AgencyCreatedCard';
import TeamCodesCard from '../components/TeamCodesCard';
import NextStepsCard from '../components/NextStepsCard';

/** The page the payment provider returns to after a payment. */
const PaymentSuccess: React.FC = () => {
  const { t } = useTranslation(['payment']);
  const { sessionId, orderId, isVerifying, error, paymentDetails, agency } = usePaymentReturn();
  const { agencyCreated, agentCoupons } = agency;
  const handleReturnHome = () => navigate(paths.account());
  const handleViewAgency = () => {
    const target = agency.agency?.slug || agency.agency?.id || agency.agency?._id;
    if (target) navigate(paths.agency(target));
  };

  if (isVerifying || agency.creatingAgency) return <VerifyingCard creatingAgency={agency.creatingAgency} />;
  if (error) return <VerificationFailedCard error={error} onReturn={handleReturnHome} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center">
          {/* Success Icon with Animation */}
          <div className="relative mb-6">
            <SoftIcon name="check" className="w-24 h-24 mx-auto animate-bounce" />
            {/* Confetti Effect */}
            <div className="absolute inset-0 flex items-center justify-center">
              <SoftIcon name="party" className="w-16 h-16 animate-ping opacity-20" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-neutral-800 mb-2">{t('success.title')}</h1>
          <p className="text-lg text-neutral-600 mb-6">
            {t('success.description')}
          </p>

          {/* Payment Details */}
          {paymentDetails && <PaymentDetailsCard paymentDetails={paymentDetails} sessionId={sessionId} orderId={orderId} />}

          {/* Agency Created Confirmation */}
          {agencyCreated && <AgencyCreatedCard agency={agency.agency} onView={handleViewAgency} />}

          {/* Agent Invitation Coupons */}
          {agencyCreated && agentCoupons.length > 0 && <TeamCodesCard agentCoupons={agentCoupons} />}

          {/* What's Next */}
          <NextStepsCard />

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleReturnHome}
              className="w-full bg-gradient-to-r from-primary to-primary-dark text-white py-3 px-6 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
            >
              {t('success.goToAccount')}
            </button>
            <button
              onClick={() => {
                navigate(paths.home());
              }}
              className="w-full text-neutral-600 hover:text-neutral-800 font-medium transition-colors py-2"
            >
              {t('success.browseProperties')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
