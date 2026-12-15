import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { CreatedAgency } from '../hooks/useAgencyAfterPayment';

/** The agency created after the payment, with the way to its page. */
const AgencyCreatedCard: React.FC<{ agency: CreatedAgency | null; onView: () => void }> = ({ agency, onView }) => {
  const { t } = useTranslation(['payment']);
  const agencyResult = { agency };
  const handleViewAgency = onView;
  return (
    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300 rounded-xl p-5 mb-6 text-left">
      <div className="flex items-start gap-3">
        <SoftIcon name="building" className="w-12 h-12 flex-shrink-0" />
        <div className="flex-1">
          <h3 className="font-bold text-amber-900 mb-1">{t('payment:ui.paymentSuccess.agencyCreatedSuccessfully', 'Agency Created Successfully!')}</h3>
          <p className="text-sm text-amber-700 mb-3">
            {t('payment:ui.paymentSuccess.yourAgency', 'Your agency')} <span className="font-semibold">{agencyResult?.agency?.name || t('payment:ui.paymentSuccess.hasBeenSetUp', 'has been set up')}</span> {t('payment:ui.paymentSuccess.isReadyToGo', 'is ready to go!')}
          </p>
          <ul className="text-sm text-amber-700 space-y-1 mb-4">
            <li className="flex items-start gap-2">
              <span className="text-amber-500">✓</span>
              <span>{t('payment:ui.paymentSuccess.inviteTeamMembersWithYour', 'Invite team members with your unique codes')}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500">✓</span>
              <span>{t('payment:ui.paymentSuccess.customizeYourAgencyProfilePage', 'Customize your agency profile page')}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500">✓</span>
              <span>{t('payment:ui.paymentSuccess.startListingPropertiesUnderYour', 'Start listing properties under your agency')}</span>
            </li>
          </ul>
          {agencyResult?.agency && (
            <button
              onClick={handleViewAgency}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <SoftIcon name="building" className="w-6 h-6" />
              {t('payment:ui.paymentSuccess.viewYourAgency', 'View Your Agency')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgencyCreatedCard;
