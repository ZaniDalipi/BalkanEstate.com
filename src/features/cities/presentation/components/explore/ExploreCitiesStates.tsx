import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { SEO } from '@/src/shared/components/seo';

/** Card-shaped placeholders while the cities load. */
export const ExploreCitiesSkeleton: React.FC = () => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <SoftIcon name="globe" className="w-9 h-9 flex-shrink-0" />
          <h2 className="text-3xl font-bold text-neutral-900">{t('hero.title')}</h2>
        </div>
        <p className="text-neutral-600 mb-8">{t('hero.discoverSubtitle')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-xl border border-neutral-200 p-6 ">
              <div className="h-6 bg-neutral-200 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-neutral-200 rounded w-1/2 mb-6"></div>
              <div className="space-y-3">
                <div className="h-4 bg-neutral-200 rounded w-full"></div>
                <div className="h-4 bg-neutral-200 rounded w-full"></div>
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ExploreCitiesLoadError: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { t } = useTranslation(['exploreCities', 'common']);
  return (
    <div className="p-8" role="alert">
      <SEO title={t('exploreCities:seo.title')} noindex />
      <div className="max-w-xl mx-auto text-center bg-white rounded-2xl shadow-md border p-10">
        <h1 className="text-xl font-semibold text-neutral-800 mb-2">
          {t('exploreCities:loadError.title', 'City data could not be loaded')}
        </h1>
        <p className="text-neutral-500 mb-6">
          {t('exploreCities:loadError.message', 'Check your connection and try again.')}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-primary px-6 py-2 font-medium text-white hover:bg-primary-dark"
        >
          {t('common:loadError.retry', 'Try again')}
        </button>
      </div>
    </div>
  );
};

export const ExploreCitiesEmpty: React.FC = () => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto text-center">
        <div className="bg-white rounded-2xl shadow-md border p-12 relative overflow-hidden">
          <div className="relative z-10">
            <SoftIcon name="home" className="block w-24 h-24 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-neutral-700 mb-2">{t('empty.title')}</h3>
            <p className="text-neutral-500">{t('empty.message')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
