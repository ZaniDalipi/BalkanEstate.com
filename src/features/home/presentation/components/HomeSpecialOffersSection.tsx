import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { usePromotionPlans } from '@/src/features/pricing';
import SpecialOfferCard from './special-offers/SpecialOfferCard';

interface Props {
  onNavigate: (path: string) => void;
}

/** The admin's special offers (nothing when there are none), each opening its plan on the pricing page. */
const HomeSpecialOffersSection: React.FC<Props> = ({ onNavigate }) => {
  const { t } = useTranslation(['pricing', 'home']);
  const { data: allPlans = [] } = usePromotionPlans();
  const offers = allPlans.filter((p) => p.isSpecialOffer);

  if (offers.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 bg-gradient-to-b from-white to-slate-50 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-100 text-rose-600 text-sm font-semibold mb-4">
            {t('pricing:specialOffers.limitedTime', 'Limited Time')}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {t('pricing:specialOffers.title', 'Special Offers')}
          </h2>
          <p className="mt-2 text-gray-500 max-w-lg mx-auto">
            {t('pricing:specialOffers.homeSubtitle', 'Boost your property listings with exclusive deals')}
          </p>
        </motion.div>

        {/* Cards */}
        <div className={`grid grid-cols-1 ${offers.length === 1 ? 'max-w-md mx-auto' : offers.length === 2 ? 'sm:grid-cols-2 max-w-3xl mx-auto' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-6`}>
          {offers.map((offer, i) => (
            <SpecialOfferCard key={offer.id} offer={offer} index={i} onOpen={() => onNavigate(`/pricing?tab=listing&offer=${offer.id}`)} />
          ))}
        </div>

        {/* View all link */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="text-center mt-8"
        >
          <button
            onClick={() => onNavigate('/pricing?tab=listing')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600 hover:text-rose-700 transition-colors"
          >
            {t('pricing:specialOffers.viewAllDeals', 'View All Promotion Plans')}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default HomeSpecialOffersSection;
