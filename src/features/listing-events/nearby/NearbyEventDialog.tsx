import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import { decodeHtmlEntities } from '@/src/shared/utils/sanitize';
import EventIcon from '../components/EventIcon';
import { eventWhen } from '../utils/eventFormat';
import { useNearbyEventDialog } from './useNearbyEventDialog';

const BTN = 'min-h-[44px] rounded-xl px-4 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2';

/**
 * "There's an open house / auction near you": the nearest one coming up
 * within 40 km, with the home, when it is and how far. × / Esc / "Not now"
 * close it for this visit; it never comes back for the same event.
 */
const NearbyEventDialog: React.FC = () => {
  const { t, i18n } = useTranslation('property');
  const reduceMotion = useReducedMotion();
  const { shown, close, isApproximate } = useNearbyEventDialog();
  const titleId = useId();
  const bodyId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const open = shown !== null;

  useEscapeLayer(panelRef, close, open);
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    primaryRef.current?.focus();
    return () => previous?.focus?.();
  }, [open]);

  if (typeof document === 'undefined') return null;
  const isAuction = shown?.event.kind === 'auction';
  const when = shown ? eventWhen(shown.event, i18n.language) : null;
  const place = shown ? decodeHtmlEntities([shown.listing.city, shown.listing.country].filter(Boolean).join(', ')) : '';
  // An IP estimate is only good to a few km: say "≈ 17", never "16.8".
  const distance = shown ? (isApproximate ? `≈ ${Math.max(1, Math.round(shown.listing.distanceKm))}` : shown.listing.distanceKm) : '';
  const image = shown?.listing.imageUrl ? optimizeImageUrl(shown.listing.imageUrl, { width: 640, height: 320 }) : '';

  const seeHome = () => {
    if (!shown) return;
    const { listing } = shown;
    close();
    navigate(paths.property(listing.id), { state: { property: listing }, direction: 'forward' });
  };

  return createPortal(
    <AnimatePresence>
      {shown && when && (
        <motion.div
          className="fixed inset-0 z-[9000] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={bodyId}
            className="dialog-fit relative w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl"
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
            initial={reduceMotion ? false : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: 24, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {image && <img src={image} alt="" className="h-40 w-full object-cover landscape:max-h-28" />}
            <button
              type="button"
              onClick={close}
              aria-label={t('listingEvents.nearby.close', { defaultValue: 'Close' })}
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-neutral-600 shadow hover:bg-white hover:text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="px-5 pt-4">
              <p className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${isAuction ? 'text-amber-700' : 'text-emerald-700'}`}>
                <EventIcon kind={shown.event.kind} className="h-5 w-5" />
                {isAuction
                  ? t('listingEvents.nearby.auctionBadge', { defaultValue: 'Auction near you' })
                  : t('listingEvents.nearby.openHouseBadge', { defaultValue: 'Open house near you' })}
              </p>
              <h2 id={titleId} className="mt-1 text-lg font-bold text-neutral-900">
                {shown.listing.title || place}
              </h2>
              <p id={bodyId} className="mt-1 text-sm text-neutral-700">
                {isAuction
                  ? t('listingEvents.nearby.auctionBody', { day: when.day, time: when.time, distance, place, defaultValue: 'Goes to auction {{day}} at {{time}}. {{place}} · {{distance}} km from you.' })
                  : t('listingEvents.nearby.openHouseBody', { day: when.day, time: when.time, distance, place, defaultValue: 'Open to visit {{day}}, {{time}}. Drop by, no appointment needed. {{place}} · {{distance}} km from you.' })}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button ref={primaryRef} type="button" onClick={seeHome} className={`${BTN} ${isAuction ? 'bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-500' : 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500'} text-white`}>
                  {t('listingEvents.nearby.seeHome', { defaultValue: 'See the home' })}
                </button>
                <button type="button" onClick={close} className={`${BTN} border border-neutral-300 text-neutral-800 hover:bg-neutral-50 focus-visible:ring-neutral-400`}>
                  {t('listingEvents.nearby.notNow', { defaultValue: 'Not now' })}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default NearbyEventDialog;
