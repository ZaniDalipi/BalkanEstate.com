import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { PropertyCard } from '@/src/features/property-details';

/** A visitor is asked to sign in. */
export const SignedOutInbox: React.FC<{ onSignIn: () => void }> = ({ onSignIn }) => {
  const { t } = useTranslation(['messages', 'nav']);
  return (
    <div className="min-h-[calc(100vh-64px)] w-full flex flex-col items-center justify-center p-4 sm:p-8 text-center">
      <SoftIcon name="envelope" className="w-14 h-14 sm:w-16 sm:h-16 mb-4" />
      <h2 className="text-xl sm:text-2xl font-bold text-neutral-800">{t('messages:inbox.loginToView')}</h2>
      <p className="text-sm sm:text-base text-neutral-600 mt-2 max-w-md">{t('messages:inbox.communicateWithSellers')}</p>
      <button
        onClick={onSignIn}
        className="mt-6 sm:mt-8 px-5 sm:px-6 py-2.5 sm:py-3 bg-primary text-white font-bold rounded-lg shadow-md hover:bg-primary-dark transition-colors text-sm sm:text-base"
      >
        {t('nav:loginRegister')}
      </button>
    </div>
  );
};

/** No conversations yet: how to start one, and three homes to start with. */
export const EmptyInbox: React.FC<{ featured: Property[]; isLoading: boolean }> = ({ featured, isLoading }) => {
  const { t } = useTranslation(['messages']);
  return (
    <div className="h-[calc(100vh-64px)] w-full overflow-y-auto">
      <div className="flex flex-col items-center px-4 sm:px-8 pt-12 pb-10 text-center">
        <SoftIcon name="envelope" className="w-14 h-14 sm:w-16 sm:h-16 mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-neutral-800">{t('messages:inbox.emptyInbox')}</h2>
        <p className="text-sm sm:text-base text-neutral-600 mt-2 max-w-md">{t('messages:inbox.inquireToStart')}</p>
        <div className="mt-8 w-full max-w-4xl text-left">
          <h3 className="text-base sm:text-lg font-semibold text-neutral-700 mb-4 text-center">{t('messages:inbox.featuredProperties')}</h3>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {[1, 2, 3].map((i) => <div key={i} className="rounded-xl bg-neutral-100 animate-pulse h-64" />)}
            </div>
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {featured.map((prop) => <PropertyCard key={prop.id} property={prop} />)}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

/** A spinner with a line of text, centred in its box. */
export const InboxWaiting: React.FC<{ label: string; className: string }> = ({ label, className }) => (
  <div className={className}>
    <div className="flex flex-col items-center gap-4">
      <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-primary"></div>
      <p className="text-sm sm:text-base text-neutral-600">{label}</p>
    </div>
  </div>
);
