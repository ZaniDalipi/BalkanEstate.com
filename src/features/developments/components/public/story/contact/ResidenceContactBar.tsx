import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, MessageSquare, Phone } from 'lucide-react';
import type { Development } from '../../../../types';
import { telHref } from '../../../../utils/builderLinks';
import { formatPrice } from '../../../../utils/format';
import { BuilderLogo } from '../../builder/BuilderLogo';
import { scrollToSection } from '../../hero/useResidenceSections';
import { useContactBarVisible } from './useContactBarVisible';

interface ResidenceContactBarProps {
  development: Development;
  priceFrom?: number | null;
  currency?: string;
}

/** Ids the bar measures: the story's start and the contact section. */
export const CONTACT_SECTION_ID = 'contact';

/**
 * Phones only: a bar fixed to the bottom of the screen with the residence,
 * the sales phone number to call, and the way to ask (the contact form) or,
 * when the residence takes no inquiries, to the apartments. It appears once
 * the reader scrolls past the top picture and steps aside while the contact
 * section itself is on screen.
 */
export const ResidenceContactBar: React.FC<ResidenceContactBarProps> = ({ development, priceFrom, currency = 'EUR' }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const visible = useContactBarVisible('overview', CONTACT_SECTION_ID);
  const phone = development.contact?.phone;
  const tel = telHref(phone);
  const canAsk = development.allowUnitInquiries !== false;
  const subline = phone ?? (priceFrom != null ? t('story.bar.from', { price: formatPrice(priceFrom, currency), defaultValue: 'From {{price}}' }) : null);

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label={t('story.bar.label', 'Contact the sales team')}
          initial={reduced ? { opacity: 0 } : { y: '110%' }}
          animate={reduced ? { opacity: 1 } : { y: 0 }}
          exit={reduced ? { opacity: 0 } : { y: '110%' }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 pt-2.5 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur-md md:left-(--sidebar-rail-w) lg:hidden"
          style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="mx-auto flex max-w-xl items-center gap-2.5">
            <BuilderLogo name={development.builder?.name || development.name} url={development.builder?.logo?.url} size={40} />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold text-slate-900">{development.name}</p>
              {subline && <p className="truncate text-xs text-slate-500">{subline}</p>}
            </div>
            {tel && (
              <a
                href={tel}
                aria-label={t('story.bar.callNumber', { phone, defaultValue: 'Call {{phone}}' })}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-800 transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Phone className="h-5 w-5" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => scrollToSection(canAsk ? CONTACT_SECTION_ID : 'units')}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {canAsk ? <MessageSquare className="h-4 w-4" aria-hidden="true" /> : <ArrowDown className="h-4 w-4" aria-hidden="true" />}
              {canAsk ? t('story.bar.ask', 'Ask') : t('immersive.cta', 'View apartments')}
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
