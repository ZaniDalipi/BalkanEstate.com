import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { usePublicDevelopment } from '../../../../hooks/useDevelopment';
import { telHref } from '../../../../../domain/builderLinks';
import { salesPhone } from '../../../../../domain/salesPhone';
import { MissingPhoneHint } from '../../story/contact/MissingPhoneHint';
import { BuilderLogo } from '../../builder/BuilderLogo';
import { GLASS_BUTTON } from '../../story/glassButtons';

/**
 * "Prefer to talk?" in the apartment panel: the builder (or the residence)
 * and a Call button to its sales number. Reads the residence already loaded
 * for the page (same query, no extra request). The number is the residence's
 * own, else its builder's; without one buyers see nothing here and the owner
 * sees how to add one.
 */
export const UnitCallCard: React.FC<{ slug: string; unitNumber: string }> = ({ slug, unitNumber }) => {
  const { t } = useTranslation('developments');
  const { development } = usePublicDevelopment(slug);
  const phone = salesPhone(development);
  const tel = telHref(phone);
  if (!development) return null;
  if (!tel) return <MissingPhoneHint development={development} />;
  const company = development.builder?.name || development.name;

  return (
    <section aria-label={t('story.inquiry.preferCall', 'Prefer to talk?')} className="thumb-glass thumb-glass--flat relative flex items-center gap-3 rounded-[24px] p-3 pl-4">
      <BuilderLogo name={company} url={development.builder?.logo?.url} size={40} />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="text-xs text-slate-500">{t('story.inquiry.preferCall', 'Prefer to talk?')}</p>
        <p className="truncate text-[15px] font-bold text-slate-900">{company}</p>
        {development.contact?.name && <p className="truncate text-xs text-slate-500">{development.contact.name}</p>}
      </div>
      <a
        href={tel}
        aria-label={t('story.unit.callAbout', { phone, unit: unitNumber, defaultValue: 'Call {{phone}} about apartment {{unit}}' })}
        className={`${GLASS_BUTTON.primary} px-4`}
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
        {t('story.bar.call', 'Call')}
      </a>
    </section>
  );
};
