import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { handleFormEnterKey } from '@/src/shared/utils/formEnterKey';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import { AGENT_MESSAGE_MAX } from '../../domain/inquiry';
import type { InquiryForm } from '../hooks/useInquiryForm';

// 16px font-size on inputs prevents iOS Safari auto-zoom on focus
const inputClasses = [
  'w-full px-3.5 py-3 text-base leading-snug',
  'text-neutral-900 bg-white',
  'border border-neutral-300 rounded-xl',
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
  'placeholder:text-neutral-400',
  'transition-shadow',
  // Prevent double-tap zoom on touch
  'touch-action-manipulation',
].join(' ');

interface Props {
  form: InquiryForm;
  firstInputRef: React.RefObject<HTMLInputElement>;
}

/** Name and email side by side, phone, the message with its counter, and send. */
const AgentInquiryForm: React.FC<Props> = ({ form, firstInputRef }) => {
  const { t } = useTranslation(['agents', 'common']);
  return (
    <form onSubmit={form.handleSubmit} className="space-y-3 sm:space-y-3.5" onKeyDown={handleFormEnterKey}>

      {/* Name + Email — stacked on mobile, side-by-side on tablet+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="ai-buyerName" className="block text-xs font-medium text-neutral-700 mb-1.5">
            {t('agents:inquiry.yourName', 'Your Name')} <span className="text-red-500" aria-hidden>*</span>
          </label>
          <input
            ref={firstInputRef}
            type="text"
            id="ai-buyerName"
            name="buyerName"
            value={form.formData.buyerName}
            onChange={form.handleChange}
            className={inputClasses}
            placeholder={t('agents:inquiry.namePlaceholder', 'John Smith')}
            autoComplete="name"
            required
            style={{ touchAction: 'manipulation' }}
          />
        </div>
        <div>
          <label htmlFor="ai-buyerEmail" className="block text-xs font-medium text-neutral-700 mb-1.5">
            {t('agents:inquiry.yourEmail', 'Your Email')} <span className="text-red-500" aria-hidden>*</span>
          </label>
          <input
            type="email"
            id="ai-buyerEmail"
            name="buyerEmail"
            value={form.formData.buyerEmail}
            onChange={form.handleChange}
            className={inputClasses}
            placeholder={t('common:ui.agentInquiryModal.youExampleCom', 'you@example.com')}
            autoComplete="email"
            inputMode="email"
            required
            style={{ touchAction: 'manipulation' }}
          />
        </div>
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs font-medium text-neutral-700 mb-1.5">
          {t('agents:inquiry.yourPhone', 'Phone')}
          <span className="text-neutral-400 font-normal ml-1">({t('common:optional', 'optional')})</span>
        </label>
        <PhoneInput
          value={form.formData.buyerPhone}
          onChange={(v) => form.setField('buyerPhone', v)}
        />
      </div>

      {/* Message + counter */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="ai-message" className="block text-xs font-medium text-neutral-700">
            {t('agents:inquiry.message', 'Your Message')} <span className="text-red-500" aria-hidden>*</span>
          </label>
          <span className={`text-xs tabular-nums ${form.formData.message.length > AGENT_MESSAGE_MAX * 0.9 ? 'text-orange-500' : 'text-neutral-400'}`}>
            {form.formData.message.length}/{AGENT_MESSAGE_MAX}
          </span>
        </div>
        <textarea
          id="ai-message"
          name="message"
          value={form.formData.message}
          onChange={form.handleChange}
          // 3 rows on mobile (saves vertical space), 4 on tablet+
          rows={3}
          className={`${inputClasses} resize-none sm:rows-4`}
          placeholder={t('agents:inquiry.messagePlaceholder', 'Tell the agent what you need help with...')}
          required
          style={{ touchAction: 'manipulation' }}
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={form.isSubmitting}
        // min-h-[52px] — generous touch target; slightly taller on mobile
        className="w-full min-h-[52px] sm:min-h-[48px] px-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 text-base sm:text-sm mt-1"
        style={{ touchAction: 'manipulation' }}
      >
        {form.isSubmitting ? (
          <>
            <svg className="animate-spin h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            {t('agents:inquiry.sending', 'Sending...')}
          </>
        ) : (
          <>
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
            {t('agents:inquiry.sendMessage', 'Send Message')}
          </>
        )}
      </button>
      <SubmitShortcutHint className="mt-2" />
    </form>
  );
};

export default AgentInquiryForm;
