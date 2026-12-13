import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Mail, Phone } from 'lucide-react';
import type { DevelopmentContact } from '../../../../../domain/types';
import { mailHref, safeWebHref, siteLabel, telHref } from '../../../../../domain/builderLinks';

interface SalesContactCardProps {
  contact?: DevelopmentContact;
  /** The number to call: the contact's own, else the builder's (see salesPhone). */
  phone?: string;
  website?: string;
}

const LINK =
  'inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/**
 * The sales contact on the dark contact band: the phone number set large as
 * the main way to reach them, the person's name, then email and website.
 * Renders nothing when the residence gives no way to reach anyone.
 */
export const SalesContactCard: React.FC<SalesContactCardProps> = ({ contact, phone, website }) => {
  const { t } = useTranslation('developments');
  const tel = telHref(phone);
  const mail = mailHref(contact?.email);
  const site = safeWebHref(website);
  if (!tel && !mail && !site) return null;

  return (
    <div className="mt-10 max-w-md rounded-3xl border border-white/15 bg-white/[0.07] p-6 backdrop-blur-md">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-200">
        {contact?.name ? t('story.cta.contact', 'Your contact') : t('story.cta.callUs', 'Call the sales team')}
      </p>
      {contact?.name && <p className="mt-1 text-lg font-semibold text-white">{contact.name}</p>}

      {tel && (
        <a
          href={tel}
          aria-label={t('story.bar.callNumber', { phone, defaultValue: 'Call {{phone}}' })}
          className="thumb-glass thumb-glass--panel thumb-glass--bright group relative mt-4 flex items-center gap-4 rounded-[22px] p-3 pr-5 text-slate-950 transition-transform active:scale-[0.98] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <span className="thumb-glass-tint flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{t('story.cta.callNow', 'Call now')}</span>
            <span className="block whitespace-nowrap text-[1.35rem] font-bold leading-tight tracking-tight tabular-nums min-[400px]:text-2xl sm:text-[1.7rem]">{phone}</span>
          </span>
        </a>
      )}

      {(mail || site) && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
          {mail && (
            <a href={mail} className={LINK}>
              <Mail className="h-4 w-4 text-sky-200" aria-hidden="true" />
              {contact?.email}
            </a>
          )}
          {site && (
            <a href={site} target="_blank" rel="noopener noreferrer" className={LINK}>
              <Globe className="h-4 w-4 text-sky-200" aria-hidden="true" />
              {siteLabel(website)}
            </a>
          )}
        </div>
      )}
    </div>
  );
};
