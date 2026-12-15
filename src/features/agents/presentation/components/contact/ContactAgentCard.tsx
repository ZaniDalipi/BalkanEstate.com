import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { ChatBubbleBottomCenterTextIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import MessengerLinks from './MessengerLinks';

interface Props {
  agent: Agent;
  firstName: string;
  onSendInquiry: () => void;
}

/** Call, email, WhatsApp/Viber, or send an inquiry. */
const ContactAgentCard: React.FC<Props> = ({ agent, firstName, onSendInquiry }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-gradient-to-b from-blue-600 to-indigo-700 rounded-2xl shadow-xl p-6 mb-6 text-white">
        <h3 className="text-xl font-bold mb-4">{t('profilePage.contact.title', { name: firstName })}</h3>

        {agent.phone && (
            <a
                href={`tel:${agent.phone}`}
                className="flex items-center gap-3 bg-white/10 hover:bg-white/20 active:bg-white/25 p-4 rounded-xl mb-3 transition-colors min-h-[56px]"
            >
                <SoftIcon name="phone" className="w-8 h-8 flex-shrink-0" />
                <div className="min-w-0">
                    <div className="font-semibold">{t('profilePage.contact.callDirect')}</div>
                    <div className="text-lg font-bold truncate">{agent.phone}</div>
                </div>
            </a>
        )}

        {agent.email && (
            <a
                href={`mailto:${agent.email}`}
                className="flex items-center gap-3 bg-white/10 hover:bg-white/20 active:bg-white/25 p-4 rounded-xl mb-3 transition-colors min-h-[56px]"
            >
                <SoftIcon name="envelope" className="w-8 h-8 flex-shrink-0" />
                <div className="min-w-0">
                    <div className="font-semibold">{t('profilePage.contact.sendEmail')}</div>
                    <div className="text-sm truncate">{agent.email}</div>
                </div>
            </a>
        )}

        {agent.phone && <MessengerLinks agentName={agent.name} phone={agent.phone} />}

    {/* Send Inquiry Button */}
        <button
            onClick={onSendInquiry}
            className="w-full flex items-center justify-center gap-3 bg-white text-blue-700 font-bold p-4 rounded-xl hover:bg-blue-50 active:bg-blue-100 transition-colors shadow-md min-h-[56px]"
        >
            <ChatBubbleBottomCenterTextIcon className="w-6 h-6" />
            <span>{t('profilePage.contact.sendInquiry', 'Send Inquiry')}</span>
        </button>
    </div>
  );
};

export default ContactAgentCard;
