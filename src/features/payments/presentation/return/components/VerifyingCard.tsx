import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogoIcon } from '@/constants';

/** Verifying the payment, or creating the agency after it. */
const VerifyingCard: React.FC<{ creatingAgency: boolean }> = ({ creatingAgency }) => {
  const { t } = useTranslation(['payment']);
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
        {/* BalkanEstate Logo with subtle breathing animation */}
        <div className="flex flex-col items-center justify-center mb-6">
          <div className="relative">
            <LogoIcon className="w-20 h-20 animate-pulse" />
            {/* Subtle glow effect */}
            <div className="absolute inset-0 w-20 h-20 bg-primary/20 rounded-full blur-xl animate-pulse" />
          </div>
          <h1 className="text-xl font-bold text-neutral-800 mt-4">
            Balkan<span className="text-primary">Estate</span><sup className="text-primary text-xs font-bold ml-0.5">AI</sup>
          </h1>
        </div>
        <h2 className="text-2xl font-bold text-neutral-800 mb-2">
          {creatingAgency ? t('payment:ui.paymentSuccess.creatingYourAgency', 'Creating Your Agency...') : t('success.verifying')}
        </h2>
        <p className="text-neutral-600">
          {creatingAgency
            ? t('payment:ui.paymentSuccess.settingUpYourAgencyProfile', 'Setting up your agency profile and generating team invitation codes...')
            : t('success.verifyingDescription')}
        </p>
        {/* Simple loading dots */}
        <div className="flex justify-center gap-1 mt-4">
          <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
};

export default VerifyingCard;
