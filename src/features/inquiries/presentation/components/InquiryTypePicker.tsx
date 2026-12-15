import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { AgentInquiryType } from '../../domain/inquiry';

interface Props {
  selected: AgentInquiryType;
  /** The chosen type and its starter message. */
  onSelect: (type: AgentInquiryType, template: string) => void;
}

/** "What's this about?": buying, selling or market information, each with a starter message. */
const InquiryTypePicker: React.FC<Props> = ({ selected, onSelect }) => {
  const { t } = useTranslation(['agents', 'common']);
  const inquiryTypes: { key: AgentInquiryType; icon: SoftIconName; label: string; template: string }[] = [
    {
      key: 'buy',
      icon: 'home',
      label: t('agents:inquiry.findProperty', 'Looking for property'),
      template: t('agents:inquiry.template1', 'Hi, I am looking for a property in your area. Can you help me find suitable options based on my requirements?'),
    },
    {
      key: 'sell',
      icon: 'clipboard',
      label: t('agents:inquiry.sellProperty', 'Selling property'),
      template: t('agents:inquiry.template2', 'Hi, I am interested in selling my property. Could you provide a market valuation and discuss your services?'),
    },
    {
      key: 'market',
      icon: 'chart',
      label: t('agents:inquiry.marketInfo', 'Market information'),
      template: t('agents:inquiry.template3', 'Hi, I would like to learn more about the real estate market in your area. Can we schedule a consultation?'),
    },
  ];

  return (
    <div className="mb-4 sm:mb-5">
      <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-2.5">
        {t('agents:inquiry.whatAbout', "What's this about?")}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {inquiryTypes.map(({ key, icon, label, template }) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key, template)}
            // min-h-[64px] ensures 44px+ touch target even with small text
            className={[
              'flex flex-col items-center justify-center gap-1.5 min-h-[64px] p-2.5 sm:p-3',
              'rounded-xl border-2 text-center transition-all',
              'text-xs font-medium leading-tight',
              'active:scale-95',
              selected === key
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-blue-300 hover:bg-blue-50/50',
            ].join(' ')}
            style={{ touchAction: 'manipulation' }}
          >
            <SoftIcon name={icon} className="w-7 h-7 sm:w-6 sm:h-6 flex-shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default InquiryTypePicker;
