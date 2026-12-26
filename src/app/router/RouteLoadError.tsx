import React, { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';

export const NotFoundPage = lazy(() => import('@/src/components/ui/not-found-2').then(m => ({ default: m.NotFound })));

/** A detail page that could not be loaded for a reason other than "not found". */
export const RouteLoadError: React.FC<{ onRetry: () => void; retrying?: boolean }> = ({ onRetry, retrying }) => {
  const { t } = useTranslation('common');
  return (
    <div role="alert" className="flex min-h-[60vh] items-center justify-center px-4">
      {/* A transient failure must never be indexed as the page's content. */}
      <Helmet>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-neutral-900">
          {t('loadError.title', 'This page could not be loaded')}
        </h1>
        <p className="mt-2 text-neutral-600">
          {t('loadError.description', 'Check your connection and try again. If it keeps happening, our servers may be busy.')}
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-5 rounded-lg bg-primary px-6 py-2 font-medium text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {retrying ? t('loadError.retrying', 'Retrying…') : t('loadError.retry', 'Try again')}
        </button>
      </div>
    </div>
  );
};
