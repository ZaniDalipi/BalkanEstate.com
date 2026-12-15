import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import FeaturedSubscriptionCard from '../../featured/FeaturedSubscriptionCard';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

interface AgencyFeaturedSectionProps {
  agencyId: string;
  /** Changes after a purchase, so the card loads the plan again. */
  refreshKey: number;
  onUpgrade: () => void;
}

/** The owner's featured-listing plan for the agency. */
const AgencyFeaturedSection: React.FC<AgencyFeaturedSectionProps> = ({ agencyId, refreshKey, onUpgrade }) => {
  const t = useAgencyT();
  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-6 md:p-8 mb-8 border border-slate-100 overflow-hidden relative">
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-violet-500/5 via-purple-500/5 to-transparent rounded-full translate-y-1/2 -translate-x-1/4"></div>
      <div className="relative">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <SoftIcon name="star" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">{t('agencyDetails:featuredSubscription.title')}</h2>
              <p className="text-xs text-slate-500">{t('agencyDetails:featuredSubscription.subtitle')}</p>
            </div>
          </div>
        </div>
        <FeaturedSubscriptionCard key={refreshKey} agencyId={agencyId} onUpgrade={onUpgrade} />
        <div className="mt-5 p-4 bg-gradient-to-br from-violet-50 to-purple-50 rounded-xl border border-violet-100">
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-violet-700">{t('agencyDetails:featuredSubscription.proTip')}</span> {t('agencyDetails:featuredSubscription.proTipMessage')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AgencyFeaturedSection;
