import React from 'react';
import { useTranslation } from 'react-i18next';
import { Facebook, Instagram, Linkedin, Youtube, type LucideIcon } from 'lucide-react';
import { SoftIcon } from '@/src/shared/illustrations';
import { BUILDER_SOCIAL_LABELS, BUILDER_SOCIAL_NETWORKS, type BuilderSocialNetwork, type DevelopmentBuilder } from '../../../../domain/types';
import { mailHref, safeWebHref, siteLabel, telHref } from '../../../../domain/builderLinks';

const SOCIAL_ICON: Record<BuilderSocialNetwork, LucideIcon> = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube };
const btn = 'thumb-glass relative inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold text-slate-900 transition-transform active:scale-[0.97] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none';

/** Website, call, email and social links of the builder; external links open in a new tab. */
export const BuilderContacts: React.FC<{ builder: DevelopmentBuilder }> = ({ builder }) => {
  const { t } = useTranslation('developments');
  const web = safeWebHref(builder.website);
  const tel = telHref(builder.phone);
  const mail = mailHref(builder.email);
  const socials = BUILDER_SOCIAL_NETWORKS.map((n) => ({ n, href: safeWebHref(builder.socials?.[n]) })).filter((s) => s.href);
  if (!web && !tel && !mail && socials.length === 0) return null;
  const newTab = <span className="sr-only">{t('explorer.tour.newTab', '(opens in a new tab)')}</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {web && (
        <a href={web} target="_blank" rel="noopener noreferrer" className={btn}>
          <SoftIcon name="globe" className="h-5 w-5" />
          {siteLabel(web)}
          {newTab}
        </a>
      )}
      {tel && (
        <a href={tel} className={btn}>
          <SoftIcon name="phone" className="h-5 w-5" />
          {builder.phone}
        </a>
      )}
      {mail && (
        <a href={mail} className={btn}>
          <SoftIcon name="envelope" className="h-5 w-5" />
          {t('builderPublic.email', 'Email')}
        </a>
      )}
      {socials.map(({ n, href }) => {
        const Icon = SOCIAL_ICON[n];
        const label = BUILDER_SOCIAL_LABELS[n];
        return (
          <a key={n} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} ${t('explorer.tour.newTab', '(opens in a new tab)')}`} className="thumb-glass relative inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
};
