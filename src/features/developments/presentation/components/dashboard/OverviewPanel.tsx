import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUnitCounts } from '../../hooks/useInventoryQuery';
import { useResidenceBilling } from '../../hooks/useResidenceBilling';
import { AVAILABILITY_META } from '../../../domain/availability';
import { CoverImageUpload } from '../shared/CoverImageUpload';
import { ResidencePlanCard } from './billing/ResidencePlanCard';
import { PublishSection } from './PublishSection';
import { ResidenceGallerySection } from './gallery/ResidenceGallerySection';
import type { Development, UnitAvailability } from '../../../domain/types';
import { Shimmer } from '../shared/Shimmer';

interface OverviewPanelProps {
  development: Development;
  canPublish: boolean;
  /** Only the owner pays for the Residence Pass. */
  canBuy: boolean;
  /** `media.upload`: may change the cover and the photos. */
  canEditPhotos?: boolean;
}

const Stat: React.FC<{ label: string; value?: number; state?: UnitAvailability; loading?: boolean }> = ({ label, value, state, loading }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4">
    <p className="flex items-center gap-1.5 text-xs font-medium uppercase text-slate-500">
      {state && <span className={`h-2 w-2 rounded-full ${AVAILABILITY_META[state].dotClass}`} aria-hidden="true" />}
      {label}
    </p>
    {loading && value === undefined ? (
      // Still counting: a placeholder, not a dash that reads like "none".
      <Shimmer className="mt-2 h-7 w-12 rounded-lg" />
    ) : (
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value ?? '—'}</p>
    )}
  </div>
);

/** Status + publish control, the Residence Pass plan, unit totals, the cover image and the photo gallery. */
export const OverviewPanel: React.FC<OverviewPanelProps> = ({ development, canPublish, canBuy, canEditPhotos = true }) => {
  const { t } = useTranslation('developments');
  const counts = useUnitCounts(development.id);
  const { billing } = useResidenceBilling(development.id);

  return (
    <div className="space-y-6">
      <PublishSection development={development} billing={billing} canPublish={canPublish} canBuy={canBuy} />
      {billing && <ResidencePlanCard developmentId={development.id} billing={billing} canBuy={canBuy} />}

      <section aria-labelledby="overview-stats">
        <h2 id="overview-stats" className="mb-3 text-base font-semibold text-slate-900">
          {t('manage.overview.units', 'Units')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={t('manage.overview.total', 'Total')} value={counts.total} loading={counts.isLoading} />
          <Stat label={t('availability.available', 'Available')} value={counts.available} state="available" loading={counts.isLoading} />
          <Stat label={t('availability.reserved', 'Reserved')} value={counts.reserved} state="reserved" loading={counts.isLoading} />
          <Stat label={t('availability.sold', 'Sold')} value={counts.sold} state="sold" loading={counts.isLoading} />
        </div>
      </section>

      <section aria-labelledby="overview-cover">
        <h2 id="overview-cover" className="mb-3 text-base font-semibold text-slate-900">
          {t('cover.heading', 'Cover image')}
        </h2>
        <CoverImageUpload developmentId={development.id} coverImage={development.coverImage} />
      </section>

      <section aria-labelledby="overview-gallery">
        <h2 id="overview-gallery" className="mb-3 text-base font-semibold text-slate-900">
          {t('gallery.heading', 'Photos')}
        </h2>
        <ResidenceGallerySection developmentId={development.id} photos={development.gallery ?? []} canEdit={canEditPhotos} />
      </section>
    </div>
  );
};
