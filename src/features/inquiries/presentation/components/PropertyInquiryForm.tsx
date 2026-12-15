import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { handleFormEnterKey } from '@/src/shared/utils/formEnterKey';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import type { InquiryForm } from '../hooks/useInquiryForm';

const floatingInputClasses = "block px-2.5 pb-2.5 pt-4 w-full text-base text-neutral-900 bg-white rounded-lg border border-neutral-300 appearance-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent peer";
const floatingLabelClasses = "absolute text-base text-neutral-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 peer-focus:px-2 peer-focus:text-primary peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1";

/** Name, email, phone and message, with three ready-made messages to start from. */
const PropertyInquiryForm: React.FC<{ form: InquiryForm }> = ({ form }) => {
  const { t } = useTranslation(['property', 'common']);
  return (
      <form onSubmit={form.handleSubmit} className="space-y-4" onKeyDown={handleFormEnterKey}>
        {/* Name */}
        <div className="relative">
          <input
            type="text"
            id="buyerName"
            name="buyerName"
            value={form.formData.buyerName}
            onChange={form.handleChange}
            className={floatingInputClasses}
            placeholder=" "
            required
          />
          <label htmlFor="buyerName" className={floatingLabelClasses}>
            {t('property:inquiry.yourName', 'Your Name')} *
          </label>
        </div>

        {/* Email */}
        <div className="relative">
          <input
            type="email"
            id="buyerEmail"
            name="buyerEmail"
            value={form.formData.buyerEmail}
            onChange={form.handleChange}
            className={floatingInputClasses}
            placeholder=" "
            required
          />
          <label htmlFor="buyerEmail" className={floatingLabelClasses}>
            {t('property:inquiry.yourEmail', 'Your Email')} *
          </label>
        </div>

        {/* Phone (optional) */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1.5">
            {t('property:inquiry.yourPhone', 'Your Phone (optional)')}
          </label>
          <PhoneInput
            value={form.formData.buyerPhone}
            onChange={(v) => form.setField('buyerPhone', v)}
          />
        </div>

        {/* Message */}
        <div className="relative">
          <textarea
            id="message"
            name="message"
            value={form.formData.message}
            onChange={form.handleChange}
            rows={4}
            className={`${floatingInputClasses} resize-none`}
            placeholder=" "
            required
          />
          <label htmlFor="message" className={`${floatingLabelClasses} peer-placeholder-shown:top-6`}>
            {t('property:inquiry.message', 'Your Message')} *
          </label>
        </div>

        {/* Quick Message Templates */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => form.setField('message', t('property:inquiry.template1', 'Hi, I am interested in this property. Is it still available? I would like to schedule a viewing.'))}
            className="text-xs px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-full text-neutral-700 transition-colors"
          >
            {t('property:inquiry.scheduleViewing', 'Schedule viewing')}
          </button>
          <button
            type="button"
            onClick={() => form.setField('message', t('property:inquiry.template2', 'Hi, I would like more information about this property. Can you provide details about the neighborhood and nearby amenities?'))}
            className="text-xs px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-full text-neutral-700 transition-colors"
          >
            {t('property:inquiry.moreInfo', 'More information')}
          </button>
          <button
            type="button"
            onClick={() => form.setField('message', t('property:inquiry.template3', 'Hi, is the price negotiable? I am a serious buyer looking to make a decision soon.'))}
            className="text-xs px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-full text-neutral-700 transition-colors"
          >
            {t('property:inquiry.priceQuestion', 'Price negotiable?')}
          </button>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={form.isSubmitting}
          className="w-full py-3 px-4 bg-primary text-white rounded-lg font-bold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {form.isSubmitting ? (
            <>
              <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {t('property:inquiry.sending', 'Sending...')}
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              {t('property:inquiry.sendInquiry', 'Send Inquiry')}
            </>
          )}
        </button>
        <SubmitShortcutHint className="mt-2" />
      </form>
  );
};

export default PropertyInquiryForm;
