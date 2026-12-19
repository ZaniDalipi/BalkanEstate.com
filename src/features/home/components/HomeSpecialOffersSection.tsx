import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { usePromotionPlans, type PromotionPlan } from '@/src/features/pricing/hooks/usePricingData';
import { SoftIcon, SOFT_ICONS, type SoftIconName } from '@/src/shared/illustrations';

/** Plan icons are admin data; older plans stored an emoji there. Only a
 *  known SoftIcon name is shown as-is, anything else gets the default. */
const offerIcon = (icon?: string): SoftIconName =>
  icon && (SOFT_ICONS as readonly string[]).includes(icon) ? (icon as SoftIconName) : 'flame';

/* ── colour presets keyed by cardStyle.gradientFrom ── */
interface ColorPreset {
  cardBg: string;
  border: string;
  iconBg: string;
  badge: string;
  priceText: string;
  check: string;
  countdown: string;
  button: string;
}

const PRESETS: Record<string, ColorPreset> = {
  slate:  { cardBg: 'bg-slate-800', border: 'border-slate-700', iconBg: 'bg-amber-500', badge: 'bg-amber-500', priceText: 'text-amber-400', check: 'text-amber-400', countdown: 'text-amber-400/70', button: 'bg-primary hover:bg-primary-dark' },
  purple: { cardBg: 'bg-blue-50', border: 'border-purple-200', iconBg: 'bg-primary', badge: 'bg-primary', priceText: 'text-purple-600', check: 'text-purple-500', countdown: 'text-purple-500', button: 'bg-primary hover:bg-primary-dark' },
  cyan:   { cardBg: 'bg-blue-50', border: 'border-cyan-300', iconBg: 'bg-primary', badge: 'bg-primary', priceText: 'text-cyan-600', check: 'text-cyan-500', countdown: 'text-cyan-500', button: 'bg-primary hover:bg-primary-dark' },
  amber:  { cardBg: 'bg-amber-50', border: 'border-amber-200', iconBg: 'bg-amber-500', badge: 'bg-amber-500', priceText: 'text-amber-600', check: 'text-amber-500', countdown: 'text-amber-500', button: 'bg-primary hover:bg-primary-dark' },
  rose:   { cardBg: 'bg-rose-50', border: 'border-rose-200', iconBg: 'bg-rose-500', badge: 'bg-rose-500', priceText: 'text-rose-600', check: 'text-rose-500', countdown: 'text-rose-500', button: 'bg-rose-500 hover:bg-rose-600' },
};

function resolvePreset(style?: PromotionPlan['cardStyle']): ColorPreset {
  const g = style?.gradientFrom || '';
  if (g.includes('slate')) return PRESETS.slate;
  if (g.includes('purple')) return PRESETS.purple;
  if (g.includes('cyan') || g.includes('blue')) return PRESETS.cyan;
  if (g.includes('amber') || g.includes('orange') || g.includes('yellow')) return PRESETS.amber;
  if (g.includes('rose') || g.includes('pink')) return PRESETS.rose;
  return PRESETS.rose;
}

function daysLeft(to?: string): number | null {
  if (!to) return null;
  return Math.max(0, Math.ceil((new Date(to).getTime() - Date.now()) / 86_400_000));
}

function lowestPrice(p: PromotionPlan['pricing']): { price: number; duration: string } {
  const opts: { price: number; duration: string }[] = [];
  if (p.duration7) opts.push({ price: p.duration7, duration: '7' });
  if (p.duration14) opts.push({ price: p.duration14, duration: '14' });
  if (p.duration28) opts.push({ price: p.duration28, duration: '28' });
  if (p.duration30) opts.push({ price: p.duration30, duration: '30' });
  if (p.duration90) opts.push({ price: p.duration90, duration: '90' });
  if (opts.length === 0) return { price: 0, duration: '30' };
  return opts.reduce((m, o) => (o.price < m.price ? o : m), opts[0]);
}

/* ── component ── */

interface Props {
  onNavigate: (path: string) => void;
}

const HomeSpecialOffersSection: React.FC<Props> = ({ onNavigate }) => {
  const { t } = useTranslation(['pricing', 'home']);
  const { data: allPlans = [] } = usePromotionPlans();
  const offers = allPlans.filter((p) => p.isSpecialOffer);

  if (offers.length === 0) return null;

  const isDark = (o: PromotionPlan) => (o.cardStyle?.gradientFrom || '').includes('slate');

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
            <SoftIcon name="bolt" className="w-5 h-5" />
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
          {offers.map((offer, i) => {
            const c = resolvePreset(offer.cardStyle);
            const dark = isDark(offer);
            const left = daysLeft(offer.availableTo);
            const { price, duration } = lowestPrice(offer.pricing);

            return (
              <motion.div
                key={offer.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                onClick={() => onNavigate(`/pricing?tab=listing&offer=${offer.id}`)}
                className={`relative rounded-2xl p-6 flex flex-col cursor-pointer ${c.cardBg} border ${c.border} hover:shadow-xl hover:scale-[1.02] transition-all duration-300`}
              >
                {/* Badge */}
                {offer.offerLabel && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <span className={`inline-flex items-center gap-1 ${c.badge} text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg`}>
                      <SoftIcon name="bolt" className="w-4 h-4" />
                      {offer.offerLabel}
                    </span>
                  </div>
                )}

                {/* Icon */}
                <SoftIcon name={offerIcon(offer.icon)} className={`w-12 h-12 mb-4 ${offer.offerLabel ? 'mt-2' : ''}`} />

                {/* Title */}
                <h3 className={`text-xl font-bold ${dark ? 'text-white' : 'text-gray-900'}`}>{offer.name}</h3>
                {offer.description && (
                  <p className={`text-sm mt-1 ${dark ? 'text-slate-400' : 'text-gray-600'}`}>{offer.description}</p>
                )}

                {/* Price */}
                <div className="mt-4 flex items-baseline gap-2">
                  {offer.originalPriceMultiplier && price > 0 && (
                    <span className={`text-sm line-through ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
                      &euro;{Math.round(price * offer.originalPriceMultiplier)}
                    </span>
                  )}
                  <span className={`text-3xl font-extrabold ${c.priceText}`}>&euro;{price}</span>
                </div>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-500' : 'text-gray-500'}`}>
                  {duration} {t('pricing:listing.days', 'days')}
                </p>

                {/* Features (max 3 on homepage) */}
                {offer.features.length > 0 && (
                  <ul className="mt-4 space-y-2 flex-grow">
                    {offer.features.slice(0, 3).map((f, j) => (
                      <li key={j} className={`flex items-center gap-2 text-sm ${dark ? 'text-slate-300' : 'text-gray-700'}`}>
                        <span className={c.check}>&#10003;</span> {f}
                      </li>
                    ))}
                  </ul>
                )}

                {/* Countdown */}
                {left !== null && left > 0 && (
                  <div className={`mt-4 flex items-center gap-1.5 text-xs font-semibold ${c.countdown}`}>
                    <SoftIcon name="clock" className="w-5 h-5" />
                    {left === 1
                      ? t('pricing:specialOffers.lastDay', 'Last day!')
                      : t('pricing:specialOffers.daysLeft', '{{days}} days left', { days: left })}
                  </div>
                )}

                {/* CTA Button */}
                <button className={`mt-5 w-full py-3 rounded-xl font-bold text-white ${c.button} transition-all shadow-md hover:shadow-lg`}>
                  {t('pricing:specialOffers.getThisDeal', 'Get This Deal')}
                </button>
              </motion.div>
            );
          })}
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
