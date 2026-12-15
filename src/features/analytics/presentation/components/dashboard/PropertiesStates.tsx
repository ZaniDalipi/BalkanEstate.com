import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Rows shaped like a listing while the stats load. */
export const LoadingSkeleton: React.FC = () => (
  <>
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="p-3 sm:p-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-20 h-16 sm:w-28 sm:h-20 bg-neutral-100 rounded-lg animate-pulse" />
          <div className="flex-1">
            <div className="h-4 bg-neutral-100 rounded w-3/4 mb-2 animate-pulse" />
            <div className="h-3 bg-neutral-100 rounded w-1/2 mb-2 animate-pulse" />
            <div className="h-1.5 bg-neutral-100 rounded w-1/3 animate-pulse" />
          </div>
          <div className="h-8 w-12 bg-neutral-100 rounded animate-pulse" />
        </div>
      </div>
    ))}
  </>
);

/** No listings yet: offer to add one. */
export const EmptyState: React.FC<{ onAddProperty: () => void }> = ({ onAddProperty }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="text-center py-10">
      <SoftIcon name="home" className="h-12 w-12 mx-auto mb-3 opacity-60" />
      <p className="text-neutral-500 text-sm mb-4">{t('analytics:properties.noProperties')}</p>
      <button
        onClick={onAddProperty}
        className="px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary-dark transition-colors"
      >
        {t('analytics:properties.addProperty')}
      </button>
    </div>
  );
};
