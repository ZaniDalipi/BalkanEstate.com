import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Phone, Send } from 'lucide-react';
import Modal from '@/src/shared/components/ui/Modal';
import type { Development } from '../../../../types';
import type { UnitMixRow } from '../../../../utils/residenceStory';
import { telHref } from '../../../../utils/builderLinks';
import { BuilderLogo } from '../../builder/BuilderLogo';
import { scrollToSection } from '../../hero/useResidenceSections';
import { ResidenceInquiryForm } from './ResidenceInquiryForm';
import { useContactBarVisible } from './useContactBarVisible';

interface ResidenceContactBarProps {
  development: Development;
  /** Apartment types, offered in the form as "interested in". */
  types: UnitMixRow[];
}

/** The contact section the bar steps aside for. */
export const CONTACT_SECTION_ID = 'contact';

const BUTTON =
  'inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

/**
 * Phones and tablets: a bar fixed to the bottom of the screen, always one tap
 * from the people behind the residence — who they are (the builder, else the
 * residence), "Call" to the sales number, and "Send inquiry", which opens the
 * inquiry form right there; it goes to the residence's owner. Without
 * inquiries the second button leads to the apartments. The bar steps aside
 * while the contact section itself is on screen.
 */
export const ResidenceContactBar: React.FC<ResidenceContactBarProps> = ({ development, types }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const visible = useContactBarVisible(CONTACT_SECTION_ID);
  const [asking, setAsking] = useState(false);
  const contact = development.contact;
  const tel = telHref(contact?.phone);
  const canAsk = development.allowUnitInquiries !== false;
  const company = development.builder?.name || development.name;
  const who = [company, contact?.name].filter(Boolean).join(' · ');

  return (
    <>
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
            <div className="mx-auto max-w-xl">
              <div className="mb-2 flex items-center gap-2">
                <BuilderLogo name={company} url={development.builder?.logo?.url} size={28} />
                <p className="min-w-0 truncate text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">{who}</span>
                </p>
              </div>
              <div className="flex gap-2">
                {tel && (
                  <a
                    href={tel}
                    aria-label={t('story.bar.callNumber', { phone: contact?.phone, defaultValue: 'Call {{phone}}' })}
                    className={`${BUTTON} border border-slate-300 bg-white text-slate-900 hover:border-primary hover:text-primary`}
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {t('story.bar.call', 'Call')}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => (canAsk ? setAsking(true) : scrollToSection('units'))}
                  className={`${BUTTON} bg-primary text-white hover:bg-primary-dark`}
                >
                  {canAsk ? <Send className="h-4 w-4" aria-hidden="true" /> : <ArrowDown className="h-4 w-4" aria-hidden="true" />}
                  {canAsk ? t('explorer.inquiry.submit', 'Send inquiry') : t('immersive.cta', 'View apartments')}
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {canAsk && (
        <Modal isOpen={asking} onClose={() => setAsking(false)} title={t('story.inquiry.heading', 'Ask the sales team')} size="md">
          <p className="mb-4 flex items-center gap-2 text-sm text-slate-600">
            <BuilderLogo name={company} url={development.builder?.logo?.url} size={32} />
            <span>{t('story.inquiry.recipient', { name: company, defaultValue: 'Your message goes straight to {{name}}.' })}</span>
          </p>
          <ResidenceInquiryForm slug={development.slug} name={development.name} types={types} phone={contact?.phone} bare />
        </Modal>
      )}
    </>
  );
};
