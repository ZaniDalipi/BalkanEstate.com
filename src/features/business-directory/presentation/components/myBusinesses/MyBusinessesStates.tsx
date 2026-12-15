import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

const PlusIcon: React.FC<{ className: string }> = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

/** Placeholders shaped like the header and the cards while the listings load. */
export const MyBusinessesSkeleton: React.FC = () => (
  <div>
    <div className="flex items-center justify-between mb-6">
      <div className="h-7 bg-neutral-200 rounded-lg w-40 animate-pulse" />
      <div className="h-10 bg-neutral-200 rounded-xl w-36 animate-pulse" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-neutral-100 rounded-2xl h-48 animate-pulse" />
      ))}
    </div>
  </div>
);

export const MyBusinessesError: React.FC = () => {
  const { t } = useTranslation('businessDirectory');
  return (
    <div className="text-center py-12">
      <SoftIcon name="store" className="block w-16 h-16 mx-auto mb-4" />
      <h3 className="text-lg font-bold text-neutral-700 mb-2">
        {t('businessDirectory:myBusinesses.errorTitle', 'Failed to load businesses')}
      </h3>
      <p className="text-neutral-500 text-sm">
        {t('businessDirectory:myBusinesses.errorMessage', 'Something went wrong. Please try again later.')}
      </p>
    </div>
  );
};

/** The title, the count and the "New Business" button. */
export const MyBusinessesHeader: React.FC<{ count: number; onCreate: () => void }> = ({ count, onCreate }) => {
  const { t } = useTranslation(['businessDirectory', 'account']);
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-neutral-900">
          {t('account:tabs.myBusinesses', 'My Businesses')}
        </h2>
        <p className="text-sm text-neutral-500 mt-0.5">
          {t('businessDirectory:myBusinesses.subtitle', { count, defaultValue: `${count} business listing${count !== 1 ? 's' : ''}` })}
        </p>
      </div>
      <button
        onClick={onCreate}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-blue-600 text-white text-sm font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all flex-shrink-0"
      >
        <PlusIcon className="w-4 h-4" />
        {t('businessDirectory:myBusinesses.createNew', 'New Business')}
      </button>
    </div>
  );
};

/** No listings yet: an invitation to create the first one. */
export const MyBusinessesEmpty: React.FC<{ onCreate: () => void }> = ({ onCreate }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <div className="text-center py-16 px-4">
      <SoftIcon name="store" className="block w-20 h-20 mx-auto mb-5" />
      <h3 className="text-lg font-bold text-neutral-700 mb-2">
        {t('businessDirectory:myBusinesses.emptyTitle', 'No businesses yet')}
      </h3>
      <p className="text-neutral-500 text-sm max-w-md mx-auto mb-6">
        {t('businessDirectory:myBusinesses.emptyMessage', 'Create your first business listing to showcase your services in the directory.')}
      </p>
      <button
        onClick={onCreate}
        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-blue-600 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
      >
        <PlusIcon className="w-5 h-5" />
        {t('businessDirectory:myBusinesses.createFirst', 'Create Business Listing')}
      </button>
    </div>
  );
};
