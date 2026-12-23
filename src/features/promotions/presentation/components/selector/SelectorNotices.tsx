import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** In urgent-badge mode, the promotion has ended: extend it first. */
export const EndedPromotionNotice: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation(['common']);
  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-800 px-5 py-4 rounded-xl mb-6 text-sm">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <SoftIcon name="warning" className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <p className="font-semibold mb-1">{t('common:promotions.promotionExpired')}</p>
          <p className="text-amber-700 mb-3">{t('common:promotions.promotionExpiredDescription')}</p>
          <button onClick={onClose} className="bg-amber-500 hover:bg-amber-600 text-white font-semibold px-4 py-2 rounded-lg transition-colors text-sm">
            {t('common:promotions.closeAndExtend')}
          </button>
        </div>
      </div>
    </div>
  );
};

/** The outcome of buying: success, or why it failed. */
export const PurchaseMessages: React.FC<{ successMessage: string | null; error: string | null }> = ({ successMessage, error }) => (
  <>
    {successMessage && (
      <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6 text-sm flex items-center gap-2" role="status">
        <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
        {successMessage}
      </div>
    )}
    {error && (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm flex items-center gap-2" role="alert">
        <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
        {error}
      </div>
    )}
  </>
);

/** Why promote: visibility, inquiries, speed. */
export const BenefitsBanner: React.FC<{ inModal: boolean; tone: string }> = ({ inModal, tone }) => {
  const { t } = useTranslation(['common']);
  const benefits = [
    { icon: 'eye', title: 'higherVisibility', note: 'topOfSearchResults' },
    { icon: 'chat', title: 'moreInquiries', note: 'seriousBuyerContacts' },
    { icon: 'bolt', title: 'sellFaster', note: 'fasterResults' },
  ] as const;
  return (
    <div className={`${tone} rounded-2xl ${inModal ? 'px-4 py-3 sm:px-6 sm:py-5 mb-4 sm:mb-6' : 'px-8 py-7 mb-10'} shadow-sm`}>
      <div className={`flex justify-center ${inModal ? 'gap-8' : 'gap-12 md:gap-16'}`}>
        {benefits.map((b) => (
          <div key={b.icon} className="flex flex-col items-center text-center">
            <SoftIcon name={b.icon} className={inModal ? 'w-12 h-12 mb-2' : 'w-14 h-14 mb-3'} />
            <h3 className={`font-semibold text-gray-900 ${inModal ? 'text-xs' : 'text-sm'}`}>{t(`common:promotions.${b.title}`)}</h3>
            {!inModal && <p className="text-xs text-gray-500 mt-0.5">{t(`common:promotions.${b.note}`)}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};
