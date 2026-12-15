import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Phone, Send } from 'lucide-react';
import type { Development } from '../../../../../domain/types';
import type { UnitMixRow } from '../../../../../domain/residenceStory';
import { telHref } from '../../../../../domain/builderLinks';
import { salesPhone } from '../../../../../domain/salesPhone';
import { GlassSheet } from '../../../shared/GlassSheet';
import { MissingPhoneHint } from './MissingPhoneHint';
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
  'relative inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-3 text-[15px] font-semibold transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transition-none';

/**
 * Phones and tablets: a bar fixed to the bottom of the screen, always one tap
 * from the people behind the residence — who they are (the builder, else the
 * residence), "Call" to the sales number (the residence's own, else the
 * builder's), and "Send inquiry", which opens the inquiry form in a sheet
 * sized for the phone; it goes to the residence's owner. Without
 * inquiries the second button leads to the apartments. The bar steps aside
 * while the contact section itself is on screen.
 */
export const ResidenceContactBar: React.FC<ResidenceContactBarProps> = ({ development, types }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const visible = useContactBarVisible(CONTACT_SECTION_ID);
  const [asking, setAsking] = useState(false);
  const contact = development.contact;
  const phone = salesPhone(development);
  const tel = telHref(phone);
  const canAsk = development.allowUnitInquiries !== false;
  const company = development.builder?.name || development.name;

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
            // Floats above the home indicator, as iOS bars do: inset from the edges and the bottom.
            className="fixed inset-x-3 z-30 md:left-[calc(var(--sidebar-rail-w)+0.75rem)] lg:hidden"
            style={{ bottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="thumb-glass thumb-glass--panel relative mx-auto max-w-xl rounded-[28px] p-2.5">
              <div className="mb-2.5 flex items-center gap-2.5 px-1.5">
                <BuilderLogo name={company} url={development.builder?.logo?.url} size={36} />
                <p className="min-w-0 truncate leading-tight">
                  <span className="block truncate text-base font-bold text-slate-900">{company}</span>
                  {contact?.name && <span className="block truncate text-xs text-slate-500">{contact.name}</span>}
                </p>
              </div>
              <MissingPhoneHint development={development} className="mb-2.5" />
              <div className="flex gap-2">
                {tel && (
                  <a
                    href={tel}
                    aria-label={t('story.bar.callNumber', { phone, defaultValue: 'Call {{phone}}' })}
                    className={`${BUTTON} thumb-glass text-slate-900`}
                  >
                    <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                    {t('story.bar.call', 'Call')}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => (canAsk ? setAsking(true) : scrollToSection('units'))}
                  className={`${BUTTON} thumb-glass-tint`}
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
        <GlassSheet open={asking} onClose={() => setAsking(false)} title={t('story.inquiry.heading', 'Ask the sales team')}>
          <div className="mb-5 flex items-center gap-3">
            <BuilderLogo name={company} url={development.builder?.logo?.url} size={48} />
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-slate-900">{company}</p>
              <p className="text-sm leading-snug text-slate-600">{t('story.inquiry.recipient', { name: company, defaultValue: 'Your message goes straight to {{name}}.' })}</p>
            </div>
          </div>
          {tel && (
            <a
              href={tel}
              aria-label={t('story.bar.callNumber', { phone, defaultValue: 'Call {{phone}}' })}
              className={`${BUTTON} thumb-glass mb-5 w-full text-slate-900`}
            >
              <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="tabular-nums">{phone}</span>
            </a>
          )}
          <MissingPhoneHint development={development} className="mb-5" />
          <ResidenceInquiryForm slug={development.slug} name={development.name} types={types} phone={phone} bare />
        </GlassSheet>
      )}
    </>
  );
};
