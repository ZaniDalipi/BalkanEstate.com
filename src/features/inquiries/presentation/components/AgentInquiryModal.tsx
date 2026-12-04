import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import { XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/components/shared/UserAvatar';
import { AGENT_MESSAGE_MAX, inquiryAgentId, inquiryBody, type AgentInquiryType } from '../../domain/inquiry';
import { sendAgentInquiry } from '../../data/inquiryApi';
import { useInquiryForm } from '../hooks/useInquiryForm';
import InquiryTypePicker from './InquiryTypePicker';
import AgentInquiryForm from './AgentInquiryForm';

interface Agent {
  id: string;
  userId?: string;
  agentId?: string;
  name: string;
  avatarUrl?: string;
  /** Their generated character, for when there is no uploaded photo. */
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
  agencyName?: string;
  city?: string;
  country?: string;
}

interface AgentInquiryModalProps {
  agent: Agent;
  isOpen: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
}

const AgentInquiryModal: React.FC<AgentInquiryModalProps> = ({
  agent,
  isOpen,
  onClose,
  defaultName = '',
  defaultEmail = '',
  defaultPhone = '',
}) => {
  const { t } = useTranslation(['agents', 'common']);
  const [inquiryType, setInquiryType] = useState<AgentInquiryType>('');
  const form = useInquiryForm({
    draftId: `agent-inquiry-${agent.userId || agent.agentId || agent.id}`,
    ns: 'agents',
    defaults: { name: defaultName, email: defaultEmail, phone: defaultPhone },
    maxMessage: AGENT_MESSAGE_MAX,
    send: (v) => {
      const agentId = inquiryAgentId(agent);
      if (!agentId) {
        throw new Error(t('agents:inquiry.agentIdentificationError', 'Unable to identify agent'));
      }
      return sendAgentInquiry({ agentId, ...inquiryBody(v) });
    },
  });
  const { success } = form;
  const firstInputRef = useRef<HTMLInputElement>(null);

  // Lock background scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  // Focus first input after open (skip on touch devices to avoid keyboard jump)
  useEffect(() => {
    if (isOpen && !success && window.matchMedia('(pointer: fine)').matches) {
      const t = setTimeout(() => firstInputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [isOpen, success]);

  const handleTypeSelect = (type: AgentInquiryType, template: string) => {
    setInquiryType(type);
    if (!form.formData.message) form.setField('message', template);
    form.setError(null);
  };

  if (!isOpen) return null;


  return (
    // Backdrop — tap outside to close
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('agents:inquiry.title', 'Contact Agent')}
      className="fixed inset-0 z-[5000] flex flex-col justify-end sm:items-center sm:justify-center bg-black/50"
      style={{ WebkitTapHighlightColor: 'transparent' }}
      onClick={onClose}
    >
      {/*
        Mobile  : full-width bottom sheet, rounded top corners, safe-area bottom padding
        Tablet+ : centred card, max-w-lg, fully rounded
      */}
      <div
        className={[
          // Base
          'bg-white flex flex-col',
          'w-full',
          // Mobile: bottom sheet, no side radius
          'rounded-t-2xl',
          // max-height uses dvh so the browser chrome doesn't cut off content
          // when the browser UI (address bar) is visible
          'max-h-[92dvh] sm:max-h-[90dvh]',
          // Tablet/desktop: centred card, fully rounded
          'sm:rounded-2xl sm:max-w-lg sm:mx-4',
          // Shadow
          'shadow-2xl',
          // Bottom-sheet slide on mobile, fade on tablet+
          'animate-sheet-up',
        ].join(' ')}
        // Stop backdrop click from closing
        onClick={e => e.stopPropagation()}
      >
        {/* ── Drag handle (mobile visual cue) ── */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 bg-neutral-300 rounded-full" />
        </div>

        {/* ── Header ── */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-5 py-3.5 flex items-center justify-between flex-shrink-0 sm:rounded-t-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-white/20 ring-2 ring-white/30 flex-shrink-0">
              <UserAvatar
                src={agent.avatarUrl}
                alt={agent.name}
                gender={agent.gender}
                seed={agent.agentId || agent.id || agent.name}
                avatarOptions={agent.avatarOptions}
                width={80}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white leading-tight truncate">
                {t('agents:inquiry.title', 'Contact Agent')}
              </h2>
              <p className="text-xs text-white/75 leading-tight truncate">
                {agent.name}{agent.agencyName ? ` · ${agent.agencyName}` : ''}
              </p>
            </div>
          </div>
          {/* Close — min 44×44 touch target */}
          <button
            onClick={onClose}
            className="flex-shrink-0 flex items-center justify-center w-11 h-11 -mr-2 text-white/70 hover:text-white rounded-xl hover:bg-white/10 active:bg-white/20 transition-colors"
            aria-label={t('common:close', 'Close')}
            style={{ touchAction: 'manipulation' }}
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div
          className="overflow-y-auto flex-1 overscroll-contain"
          // Safe-area bottom padding so content isn't hidden behind home indicator
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          {success ? (
            <div className="text-center py-12 px-6">
              <SoftIcon name="check" className="mx-auto h-16 w-16 mb-4" />
              <h3 className="text-xl font-bold text-neutral-900 mb-2">
                {t('agents:inquiry.successTitle', 'Message Sent!')}
              </h3>
              <p className="text-neutral-500 text-sm mb-6 max-w-xs mx-auto">
                {t('agents:inquiry.successMessage', 'Your message has been sent to the agent. They will contact you soon.')}
              </p>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors text-sm min-h-[44px]"
                style={{ touchAction: 'manipulation' }}
              >
                {t('common:close', 'Close')}
              </button>
            </div>
          ) : (
            <div className="p-4 sm:p-5">

              <InquiryTypePicker selected={inquiryType} onSelect={handleTypeSelect} />

              {/* ── Error banner ── */}
              {form.error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2">
                  <SoftIcon name="warning" className="w-5 h-5 flex-shrink-0" />
                  <p className="text-red-700 text-sm">{form.error}</p>
                </div>
              )}

              <FormLeaveGuard dirty={isOpen && form.isDirty} bypassRef={form.draft.stoppedRef} onDiscard={form.draft.finish} />

              <DraftRestoredNotice savedAt={form.draft.restoredAt} onDiscard={form.discardDraft} className="mb-4" />

              <AgentInquiryForm form={form} firstInputRef={firstInputRef} />

              <p className="mt-3 text-xs text-neutral-400 text-center leading-relaxed">
                {t('agents:inquiry.privacyNote', 'By submitting, you agree to be contacted by the agent regarding your inquiry.')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgentInquiryModal;
