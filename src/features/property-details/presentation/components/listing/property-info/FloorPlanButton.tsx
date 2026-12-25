import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FloorplanLevel } from '@/src/shared/types/property.types';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

/** Opens the floor-plan viewer: the first plan's thumbnail, and how many floors there are. */
export const FloorPlanButton: React.FC<{ plans: FloorplanLevel[]; onOpen: () => void }> = ({ plans, onOpen }) => {
  const { t } = useTranslation(['property', 'agents']);
  return (
    <div className="col-span-2 sm:col-span-3 lg:col-span-4 mt-2">
      <button
        onClick={onOpen}
        className="w-full flex items-center gap-3 py-3 px-4 rounded-xl bg-primary/5 hover:bg-primary-dark border border-primary/15 hover:border-primary/25 hover:shadow-md transition-all duration-300 group"
      >
        <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-primary/20 flex-shrink-0 bg-white shadow-sm">
          <img
            src={optimizeImageUrl(plans[0].url, { width: 96, quality: 'auto' }) || plans[0].url}
            alt=""
            className="w-full h-full object-cover transition-transform duration-300"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-primary/10 group-hover:bg-transparent transition-colors" />
        </div>
        <div className="flex flex-col items-start gap-0.5">
          <span className="text-sm font-semibold text-primary">{t('details.viewFloorPlan')}</span>
          <span className="text-[11px] text-primary/50">
            {plans.length > 1
              ? t('details.floorPlanFloorsHint', '{{count}} floors · photos marked on the plan', { count: plans.length })
              : t('details.floorPlanInteractiveHint', 'Interactive viewer with zoom, pan & labels')}
          </span>
        </div>
        <svg className="w-5 h-5 text-primary/40 ml-auto group-hover:text-primary/70 group-hover:translate-x-0.5 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </button>
    </div>
  );
};
