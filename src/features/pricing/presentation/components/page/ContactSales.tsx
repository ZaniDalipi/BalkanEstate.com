import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PricingT } from '../shared/pricingT';

interface Props {
  t: PricingT;
  open: boolean;
  onToggle: () => void;
  email: string;
  phone: string;
}

/** "Contact our sales team" and its email / phone menu above the button. */
const ContactSales: React.FC<Props> = ({ t, open, onToggle, email, phone }) => (
  <>
    <p className="text-gray-600 mb-4">
      {t('pricing:contact.haveQuestions', 'Have questions?')}
    </p>
    <div className="relative inline-block">
      <button
        onClick={onToggle}
        className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition-colors shadow-md"
      >
        <SoftIcon name="envelope" className="w-6 h-6" />
        {t('pricing:contact.contactSales', 'Contact our sales team')}
        <svg className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Contact popup - positioned above button with smooth fade */}
      <div
        className={`absolute bottom-full left-1/2 mb-2 bg-white rounded-xl shadow-md border border-gray-200 py-2 min-w-[280px] z-20 transition-all duration-200 ease-out ${
          open
            ? 'opacity-100 visible -translate-x-1/2 translate-y-0'
            : 'opacity-0 invisible -translate-x-1/2 translate-y-2 pointer-events-none'
        }`}
      >
        <a
          href={`mailto:${email}?subject=BalkanEstate%20Pricing%20Inquiry`}
          className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
        >
          <SoftIcon name="envelope" className="w-10 h-10 flex-shrink-0" />
          <div className="text-left">
            <p className="text-sm font-semibold text-gray-900">{t('pricing:contact.sendEmail', 'Send us an email')}</p>
            <p className="text-xs text-gray-500">{email}</p>
          </div>
        </a>
        <a
          href={`tel:${phone.replace(/\s/g, '')}`}
          className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
        >
          <SoftIcon name="phone" className="w-10 h-10 flex-shrink-0" />
          <div className="text-left">
            <p className="text-sm font-semibold text-gray-900">{t('pricing:contact.giveCall', 'Give us a call')}</p>
            <p className="text-xs text-gray-500">{phone}</p>
          </div>
        </a>
      </div>
    </div>
  </>
);

export default ContactSales;
