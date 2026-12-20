import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SoftIconName } from '@/src/shared/illustrations';
import type { PricingT } from '../shared/pricingT';

type LegalPage = 'terms' | 'privacy' | 'refund';

const LegalButton: React.FC<{ icon: SoftIconName; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-xl border border-gray-200 hover:border-primary hover:bg-primary/5 transition-all duration-200 group"
  >
    <SoftIcon name={icon} className="w-6 h-6" />
    <span className="text-sm font-medium text-gray-700 group-hover:text-primary">{label}</span>
  </button>
);

/** The payment policies (required for the payment provider's domain approval). */
const LegalLinks: React.FC<{ t: PricingT; onOpen: (page: LegalPage) => void }> = ({ t, onOpen }) => (
  <div className="mt-12 sm:mt-16">
    <div className="bg-gradient-to-r from-slate-50 via-white to-slate-50 rounded-2xl border border-gray-200 p-6 sm:p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-center gap-2 mb-4">
        <SoftIcon name="lock" className="w-6 h-6" />
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
          {t('pricing:legal.title', 'Secure Payments & Policies')}
        </h4>
      </div>
      <p className="text-sm text-gray-600 text-center mb-6">
        {t('pricing:legal.description', 'All payments are processed securely by Paysera. By subscribing, you agree to our policies:')}
      </p>
      <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
        <LegalButton icon="docCheck" label={t('pricing:legal.termsOfService', 'Terms of Service')} onClick={() => onOpen('terms')} />
        <LegalButton icon="lock" label={t('pricing:legal.privacyPolicy', 'Privacy Policy')} onClick={() => onOpen('privacy')} />
        <LegalButton icon="shield" label={t('pricing:legal.refundPolicy', 'Refund Policy')} onClick={() => onOpen('refund')} />
      </div>
      <p className="text-xs text-gray-500 text-center mt-4">
        {t('pricing:legal.providerNote', 'Payments handled securely by Paysera. VAT/taxes included where applicable.')}
      </p>
    </div>
  </div>
);

export default LegalLinks;
