import React from 'react';
import { useTranslation } from 'react-i18next';
import { UnitCardSkeleton } from './UnitCardSkeleton';

/** The homes grid while it loads or changes: placeholder cards, announced once to screen readers. */
export const UnitsGridSkeleton: React.FC<{ count: number }> = ({ count }) => {
  const { t } = useTranslation('developments');
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{t('story.loading.homes', 'Loading homes…')}</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, i) => (
          <UnitCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
};
