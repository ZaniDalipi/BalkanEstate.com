import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

const CHIP = 'px-2.5 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs font-semibold text-primary-dark bg-primary-light rounded-full hover:bg-primary/20 transition-colors whitespace-nowrap';

/** Ready-made messages: book a tour, ask for details, make an offer. */
const QuickReplies: React.FC<{ onSend: (text: string) => void }> = ({ onSend }) => {
  const { t } = useTranslation(['messages']);
  return (
    <div className="px-2 py-1.5 sm:p-2 border-t border-neutral-200 flex-shrink-0 overflow-x-auto">
      <div className="flex items-center gap-1.5 sm:gap-2 sm:justify-center min-w-max sm:min-w-0 sm:flex-wrap">
        <button onClick={() => onSend(t('quickReplies.scheduleTourMessage'))} className={`flex items-center gap-1 sm:gap-2 ${CHIP}`}>
          <SoftIcon name="calendar" className="w-4 h-4 sm:w-5 sm:h-5" /> {t('quickReplies.scheduleTour')}
        </button>
        <button onClick={() => onSend(t('quickReplies.requestInfoMessage'))} className={CHIP}>
          {t('quickReplies.requestInfo')}
        </button>
        <button onClick={() => onSend(t('quickReplies.makeOfferMessage'))} className={CHIP}>
          {t('quickReplies.makeOffer')}
        </button>
      </div>
    </div>
  );
};

export default QuickReplies;
