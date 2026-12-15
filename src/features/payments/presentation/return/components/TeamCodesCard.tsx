import React from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardDocumentIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import type { TeamCoupon } from '../../../domain/paymentReturn';
import { useCopiedIndex } from '../hooks/useCopiedIndex';

/** The agency's team invitation codes, each with a copy button. */
const TeamCodesCard: React.FC<{ agentCoupons: TeamCoupon[] }> = ({ agentCoupons }) => {
  const { t } = useTranslation(['payment']);
  const { copiedIndex: copiedCouponIndex, copy: handleCopyCoupon } = useCopiedIndex();
  return (
    <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-300 rounded-xl p-5 mb-6 text-left">
      <div className="flex items-start gap-3">
        <SoftIcon name="ticket" className="w-12 h-12 flex-shrink-0" />
        <div className="flex-1">
          <h3 className="font-bold text-purple-900 mb-1">{t('payment:ui.paymentSuccess.teamInvitationCodes', 'Team Invitation Codes')}</h3>
          <p className="text-sm text-purple-700 mb-3">
            {t('payment:ui.paymentSuccess.shareTheseCodesWithYour', 'Share these codes with your team members. Each code grants Pro Agent status when they register.')}
          </p>
          <div className="space-y-2">
            {agentCoupons.map((coupon, index) => (
              <div
                key={coupon.code}
                className="flex items-center gap-2 bg-white/80 rounded-lg p-2 border border-purple-200"
              >
                <code className="flex-1 font-mono text-sm text-purple-900 font-semibold tracking-wider">
                  {coupon.code}
                </code>
                <button
                  onClick={() => handleCopyCoupon(coupon.code, index)}
                  className={`p-2 rounded-lg transition-all ${
                    copiedCouponIndex === index
                      ? 'bg-green-100 text-green-600'
                      : 'bg-purple-100 text-purple-600 hover:bg-purple-200'
                  }`}
                  title={copiedCouponIndex === index ? t('payment:ui.paymentSuccess.copied', 'Copied!') : t('payment:ui.paymentSuccess.copyCode', 'Copy code')}
                >
                  <ClipboardDocumentIcon className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs text-purple-600 mt-3 flex items-center gap-1">
            <span>{t('payment:ui.paymentSuccess.theseCodesHaveAlsoBeen', 'These codes have also been sent to your email')}</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default TeamCodesCard;
