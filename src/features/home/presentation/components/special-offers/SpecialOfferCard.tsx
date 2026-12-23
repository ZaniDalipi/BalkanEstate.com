import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import type { PromotionPlan } from '@/src/features/pricing';
import { SoftIcon, SOFT_ICONS, type SoftIconName } from '@/src/shared/illustrations';
import { daysLeft, lowestPrice, offerTone, type OfferTone } from '../../../domain/specialOffers';

/** Plan icons are admin data; older plans stored an emoji there. Only a
 *  known SoftIcon name is shown as-is, anything else gets the default. */
const offerIcon = (icon?: string): SoftIconName =>
  icon && (SOFT_ICONS as readonly string[]).includes(icon) ? (icon as SoftIconName) : 'flame';

interface ColorPreset {
  cardBg: string; border: string; iconBg: string; badge: string;
  priceText: string; check: string; countdown: string; button: string;
}

const PRESETS: Record<OfferTone, ColorPreset> = {
  slate:  { cardBg: 'bg-slate-800', border: 'border-slate-700', iconBg: 'bg-amber-500', badge: 'bg-amber-500', priceText: 'text-amber-400', check: 'text-amber-400', countdown: 'text-amber-400/70', button: 'bg-primary hover:bg-primary-dark' },
  purple: { cardBg: 'bg-blue-50', border: 'border-purple-200', iconBg: 'bg-primary', badge: 'bg-primary', priceText: 'text-purple-600', check: 'text-purple-500', countdown: 'text-purple-500', button: 'bg-primary hover:bg-primary-dark' },
  cyan:   { cardBg: 'bg-blue-50', border: 'border-cyan-300', iconBg: 'bg-primary', badge: 'bg-primary', priceText: 'text-cyan-600', check: 'text-cyan-500', countdown: 'text-cyan-500', button: 'bg-primary hover:bg-primary-dark' },
  amber:  { cardBg: 'bg-amber-50', border: 'border-amber-200', iconBg: 'bg-amber-500', badge: 'bg-amber-500', priceText: 'text-amber-600', check: 'text-amber-500', countdown: 'text-amber-500', button: 'bg-primary hover:bg-primary-dark' },
  rose:   { cardBg: 'bg-rose-50', border: 'border-rose-200', iconBg: 'bg-rose-500', badge: 'bg-rose-500', priceText: 'text-rose-600', check: 'text-rose-500', countdown: 'text-rose-500', button: 'bg-rose-500 hover:bg-rose-600' },
};

/** One special offer: badge, icon, name, struck-through and current price, three features, countdown. */
const SpecialOfferCard: React.FC<{ offer: PromotionPlan; index: number; onOpen: () => void }> = ({ offer, index, onOpen }) => {
  const { t } = useTranslation(['pricing', 'home']);
  const tone = offerTone(offer.cardStyle?.gradientFrom);
  const c = PRESETS[tone];
  const dark = tone === 'slate';
  const left = daysLeft(offer.availableTo);
  const { price, duration } = lowestPrice(offer.pricing);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      onClick={onOpen}
      className={`relative rounded-2xl p-6 flex flex-col cursor-pointer ${c.cardBg} border ${c.border} hover:shadow-md hover:scale-[1.02] transition-all duration-300`}
    >
      {offer.offerLabel && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <span className={`inline-flex items-center gap-1 ${c.badge} text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg`}>
            {offer.offerLabel}
          </span>
        </div>
      )}

      <SoftIcon name={offerIcon(offer.icon)} className={`w-12 h-12 mb-4 ${offer.offerLabel ? 'mt-2' : ''}`} />

      <h3 className={`text-xl font-bold ${dark ? 'text-white' : 'text-gray-900'}`}>{offer.name}</h3>
      {offer.description && (
        <p className={`text-sm mt-1 ${dark ? 'text-slate-400' : 'text-gray-600'}`}>{offer.description}</p>
      )}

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

      {left !== null && left > 0 && (
        <div className={`mt-4 flex items-center gap-1.5 text-xs font-semibold ${c.countdown}`}>
          <SoftIcon name="clock" className="w-5 h-5" />
          {left === 1
            ? t('pricing:specialOffers.lastDay', 'Last day!')
            : t('pricing:specialOffers.daysLeft', '{{days}} days left', { days: left })}
        </div>
      )}

      <button className={`mt-5 w-full py-3 rounded-xl font-bold text-white ${c.button} transition-all shadow-md hover:shadow-lg`}>
        {t('pricing:specialOffers.getThisDeal', 'Get This Deal')}
      </button>
    </motion.div>
  );
};

export default SpecialOfferCard;
