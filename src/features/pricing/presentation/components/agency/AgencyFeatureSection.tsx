import React from 'react';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import EnterprisePlanCard from '../plans/EnterprisePlanCard';
import DurationPills from '../shared/DurationPills';
import AgencyPlanCard from './AgencyPlanCard';
import { agencyDurationOptions } from './agencyDurations';
import type { AgencyDuration, Product, PromotionPlan } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

interface AgencyFeatureSectionProps {
  t: PricingT;
  currentUserAgencyId: string | undefined;
  agencyFeaturePlans: PromotionPlan[];
  loadingPlans: boolean;
  getAgencyPrice: (tier: string, duration: number) => number;
  selectedAgencyDuration: AgencyDuration;
  setSelectedAgencyDuration: (d: AgencyDuration) => void;
  onAgencyFeature: (tier: string) => void;
  enterpriseProduct: Product | undefined;
  onPlanSelection: (product: Product) => void;
  isActivePlan: (productId: string) => boolean;
  isPlanDisabled: (productId: string) => boolean;
}

const gridClass = (count: number) =>
  count === 1 ? '' : count === 2
    ? 'grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto'
    : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto';

/** The "Agency" tab: the Enterprise plan, then featuring the agency for a while. */
const AgencyFeatureSection: React.FC<AgencyFeatureSectionProps> = (p) => {
  const { t, agencyFeaturePlans: plans, loadingPlans } = p;
  const durations = agencyDurationOptions(t);

  return (
    <Animated variant="fadeInUp" className="max-w-6xl mx-auto">
      {!p.currentUserAgencyId && (
        <div className="mb-6 bg-blue-50 rounded-2xl p-6 border border-blue-200 max-w-2xl mx-auto">
          <div className="flex items-start gap-3">
            <SoftIcon name="info" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h4 className="font-bold text-gray-900">{t('pricing:agency.needAgency', 'Don\'t have an agency yet?')}</h4>
              <p className="text-sm text-gray-600 mt-1">
                {t('pricing:agency.needAgencyDescription', 'Subscribe to our Enterprise plan to create your agency and unlock these features.')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Enterprise plan - same card as the "For Sellers" tab */}
      {p.enterpriseProduct && (
        <div className="mb-14">
          <div className="text-center mb-6">
            <h3 className="text-2xl font-bold text-gray-900">
              {t('pricing:agency.enterpriseTitle', 'Agency Enterprise Plan')}
            </h3>
            <p className="mt-2 text-gray-600">
              {t('pricing:agency.enterpriseSubtitle', 'Everything your agency needs — team members, branding page and more.')}
            </p>
          </div>
          <EnterprisePlanCard
            t={t}
            enterpriseProduct={p.enterpriseProduct}
            onPlanSelection={p.onPlanSelection}
            isActivePlan={p.isActivePlan}
            isPlanDisabled={p.isPlanDisabled}
            className="max-w-md mx-auto"
          />
        </div>
      )}

      <div className="text-center mb-8">
        <SoftIcon name="building" className="w-16 h-16 mx-auto mb-4" />
        <h3 className="text-2xl font-bold text-gray-900">{t('pricing:agency.title', 'Agency Features')}</h3>
        <p className="mt-2 text-gray-600">{t('pricing:agency.subtitle', 'Get your agency featured everywhere on the platform')}</p>
      </div>

      <DurationPills options={durations} selected={p.selectedAgencyDuration} onSelect={p.setSelectedAgencyDuration} />

      {loadingPlans && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-500/20 border-t-amber-500"></div>
        </div>
      )}

      {!loadingPlans && plans.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">{t('pricing:agency.noPlans', 'No agency feature plans available at this time.')}</p>
        </div>
      )}

      {!loadingPlans && plans.length > 0 && (
        <div className={gridClass(plans.length)}>
          {plans.map((plan) => (
            <AgencyPlanCard
              key={plan.id}
              t={t}
              plan={plan}
              durations={durations}
              selectedDuration={p.selectedAgencyDuration}
              onSelectDuration={p.setSelectedAgencyDuration}
              priceOf={p.getAgencyPrice}
              onFeature={p.onAgencyFeature}
            />
          ))}
        </div>
      )}
    </Animated>
  );
};

export default AgencyFeatureSection;
