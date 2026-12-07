import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import PropertyCard from '@/src/features/property-details/components/PropertyCard';
import type { Property } from '@/src/shared/types';
import EventIcon from './EventIcon';
import { safeHttpUrl } from '../utils/eventFormat';

interface HomeEventRowProps {
  id: string;
  kind: 'openHouse' | 'auction';
  title: string;
  subtitle: string;
  listings: Property[] | undefined;
  isLoading: boolean;
  onSeeAll: () => void;
}

const CARD = 'w-[280px] flex-shrink-0 snap-start sm:w-[310px]';

/** A card-shaped shimmer while the row loads. */
const CardPlaceholder: React.FC = () => (
  <li className={CARD} aria-hidden="true">
    <div className="overflow-hidden rounded-2xl border border-neutral-100">
      <div className="h-48 bg-neutral-200 motion-safe:animate-shimmer" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-1/3 rounded bg-neutral-200 motion-safe:animate-shimmer" />
        <div className="h-5 w-2/3 rounded bg-neutral-200 motion-safe:animate-shimmer" />
        <div className="h-4 w-1/2 rounded bg-neutral-100 motion-safe:animate-shimmer" />
      </div>
    </div>
  </li>
);

/** Under an auction card: where to bid or read the terms (http(s) links only). */
const AuctionLink: React.FC<{ url?: string }> = ({ url }) => {
  const { t } = useTranslation('property');
  const href = safeHttpUrl(url);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-semibold text-amber-800 hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
    >
      {t('listingEvents.auctionLink', { defaultValue: 'Go to the auction page' })}
      <span aria-hidden="true">↗</span>
    </a>
  );
};

/**
 * One home-page row of listings with an event (open houses this week,
 * auctions coming up). Shimmering cards while it loads; hidden when it ends
 * empty or fails — it is a bonus, never a blank box.
 */
const HomeEventRow: React.FC<HomeEventRowProps> = ({ id, kind, title, subtitle, listings, isLoading, onSeeAll }) => {
  const { t } = useTranslation('property');
  const reduceMotion = useReducedMotion();
  if (!isLoading && (!listings || listings.length === 0)) return null;

  return (
    <section aria-labelledby={id} aria-busy={isLoading || undefined} className="bg-white py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id={id} className="flex items-center gap-2 text-xl font-bold text-gray-900 sm:text-2xl">
              <EventIcon kind={kind} className="h-7 w-7" />
              {title}
            </h2>
            <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          </div>
          <button type="button" onClick={onSeeAll} className="min-h-[44px] rounded-lg px-3 text-sm font-semibold text-primary hover:bg-primary/10">
            {t('listingEvents.seeAll', { defaultValue: 'See all' })}
          </button>
        </div>
        <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-9 pt-5 scrollbar-hide">
          {isLoading
            ? [0, 1, 2, 3].map((i) => <CardPlaceholder key={i} />)
            : listings?.map((p) => (
              <motion.li key={p.id} className={CARD} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                <PropertyCard property={p} />
                <AuctionLink url={kind === 'auction' ? p.auction?.url : undefined} />
              </motion.li>
            ))}
        </ul>
      </div>
    </section>
  );
};

export default HomeEventRow;
