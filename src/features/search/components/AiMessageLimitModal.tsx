import { dateLocale } from '@/src/shared/utils/dateText';
import React from 'react';
import { useTranslation } from 'react-i18next';
import WithPlanNumbers from '@/src/features/pricing/components/WithPlanNumbers';
import { amountText, UNLIMITED } from '@/src/features/pricing/domain/planNumbers';
import Modal from '@/components/shared/Modal';
import { useAppContext } from '@/context/AppContext';
import { UserRole } from '@/types';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { AskForMore } from '@/src/features/usage';
import { SoftIcon } from '@/src/shared/illustrations';

interface AiMessageLimitInfo {
  limit: number;
  used: number;
  remaining: number;
  resetDate: string;
}

interface AiMessageLimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  limitInfo: AiMessageLimitInfo | null;
}

const ArrowRightIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const AiMessageLimitModal: React.FC<AiMessageLimitModalProps> = ({
  isOpen,
  onClose,
  limitInfo,
}) => {
  const { t } = useTranslation(['search', 'modals', 'pricing']);
  const { state } = useAppContext();

  const userRole = state.currentUser?.role;
  const isSeller = userRole === UserRole.PRIVATE_SELLER || userRole === UserRole.AGENT;

  const aiMessagesText = (amount: number): string => amount === UNLIMITED
    ? t('search:ai.limitReached.benefit1', 'Unlimited AI property assistant messages')
    : t('pricing:featureTranslations.limitedAiMessages', { count: amountText(amount) as unknown as number, defaultValue: '{{count}} AI messages per month' });

  const resetDateFormatted = limitInfo?.resetDate
    ? new Date(limitInfo.resetDate).toLocaleDateString(dateLocale(), {
        month: 'long',
        day: 'numeric',
      })
    : '';

  const handleUpgrade = () => {
    onClose();
    setTimeout(() => {
      navigate(paths.pricing());
    }, 150);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="">
      <div className="text-center p-4 sm:p-6">
        {/* Title */}
        <h3 className="text-2xl font-bold text-neutral-800 mb-3">
          {t('search:ai.limitReached.title')}
        </h3>

        {/* Message */}
        <p className="text-neutral-600 mb-2">
          {t('search:ai.limitReached.message', { limit: limitInfo?.limit ?? 0 })}
        </p>

        {/* Reset date info */}
        {resetDateFormatted && (
          <p className="text-sm text-neutral-500 mb-6">
            {t('search:ai.limitReached.resetsOn', { date: resetDateFormatted })}
          </p>
        )}

        {/* Upgrade benefits */}
        <div className="bg-blue-50 border-2 border-violet-200 rounded-xl p-4 mb-6 text-left">
          <p className="font-bold text-violet-800 text-base mb-3">
            {isSeller
              ? t('search:ai.limitReached.upgradeToSellerPro', 'Upgrade to Seller Pro:')
              : t('search:ai.limitReached.upgradeToBuyerPro', 'Upgrade to Buyer Pro:')}
          </p>
          <ul className="space-y-2">
            <li className="flex items-start gap-2 text-sm text-violet-700">
              <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
              <WithPlanNumbers>{({ pro, buyer }) => aiMessagesText((isSeller ? pro : buyer).aiMessages)}</WithPlanNumbers>
            </li>
            <li className="flex items-start gap-2 text-sm text-violet-700">
              <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
              {isSeller
                ? t('search:ai.limitReached.sellerBenefit2')
                : t('search:ai.limitReached.buyerBenefit2')}
            </li>
            <li className="flex items-start gap-2 text-sm text-violet-700">
              <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
              {isSeller
                ? t('search:ai.limitReached.sellerBenefit3')
                : t('search:ai.limitReached.buyerBenefit3')}
            </li>
          </ul>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleUpgrade}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg shadow-lg transition-all transform "
          >
            {isSeller
              ? t('search:ai.limitReached.viewSellerPlans')
              : t('search:ai.limitReached.viewBuyerPlans')}
            <ArrowRightIcon className="w-5 h-5" />
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-neutral-100 text-neutral-700 font-semibold rounded-lg hover:bg-neutral-200 transition-colors"
          >
            {t('modals:common.maybeLater')}
          </button>
        </div>

        <AskForMore name="ai_messages" atOnce className="mt-3" />

        {/* Reset note */}
        <p className="text-xs text-neutral-500 mt-4">
          {t('search:ai.limitReached.freeNote', { limit: limitInfo?.limit ?? 0 })}
        </p>
      </div>
    </Modal>
  );
};

export default AiMessageLimitModal;
