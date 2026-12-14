import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { noSubscriptionBenefits } from '../../../domain/noSubscriptionOffer';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** No plan (or it has ended): the buyer or seller offer, its benefits and a link to the plans. */
const NoSubscriptionView: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { user, products } = m;
  const isBuyerRole = user?.role === 'buyer';
  const noBenefits = noSubscriptionBenefits(products, isBuyerRole);
  return (
    <div className="max-w-2xl mx-auto">
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-primary-light/10 to-primary-light/5 rounded-2xl shadow-lg border border-primary/10 p-8 md:p-12">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/5 rounded-full blur-3xl -z-10"></div>

        <div className="text-center space-y-6">
          <SoftIcon name="sparkles" className="inline-block w-20 h-20 mb-2" />

          <div>
            <h3 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-3">
              {isBuyerRole ? t('management.getBuyerPro', 'Get Buyer Pro') : t('management.upgradeListings', 'Upgrade Your Listings')}
            </h3>
            <p className="text-neutral-600 text-lg max-w-md mx-auto">
              {isBuyerRole
                ? t('management.buyerDescription', 'Be the first to know about new properties matching your criteria')
                : t('management.sellerDescription', 'Publish more listings, boost visibility, and grow your business')}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 max-w-lg mx-auto pt-4">
            {noBenefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-primary/10 shadow-sm">
                <CheckCircleIcon className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="text-sm font-medium text-neutral-700">{benefit}</span>
              </div>
            ))}
          </div>

          <a
            href="/subscribe"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-300 mt-4 cursor-pointer"
          >
            <SoftIcon name="sparkles" className="w-6 h-6" />
            {t('management.viewPlans', 'View Plans & Pricing')}
          </a>
        </div>
      </div>
    </div>
  );
};

export default NoSubscriptionView;
