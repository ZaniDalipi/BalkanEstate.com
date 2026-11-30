import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { Development } from '../../../types';
import { residencePhotos } from '../../../utils/residencePhotos';
import { ACCENT } from './AccentTitle';
import { SectionIntro } from './SectionIntro';
import { Reveal } from './Reveal';
import type { UnitMixRow } from '../../../utils/residenceStory';
import { ResidenceInquiryForm } from './contact/ResidenceInquiryForm';
import { CONTACT_SECTION_ID } from './contact/ResidenceContactBar';
import { SalesContactCard } from './contact/SalesContactCard';


interface ResidenceContactBandProps {
  development: Development;
  onViewHomes: () => void;
  /** Apartment types, offered in the form as "interested in". */
  types: UnitMixRow[];
}

/**
 * The page's closing invitation: the homes, the sales contact's phone, email
 * and website, and (when the residence accepts inquiries) a form to ask.
 */
export const ResidenceContactBand: React.FC<ResidenceContactBandProps> = ({ development, onViewHomes, types }) => {
  const { t } = useTranslation('developments');
  const photos = residencePhotos(development);
  const photo = photos[1] ?? photos[0];

  return (
    <section id={CONTACT_SECTION_ID} aria-labelledby="contact-heading" className="relative isolate mt-16 scroll-mt-24 overflow-hidden rounded-[32px] bg-slate-950 px-6 py-16 sm:px-12 sm:py-24">
      {photo && <img src={optimizeImageUrl(photo, { width: 1600 })} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-950/85 to-primary/40" aria-hidden="true" />
      <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
        <div className={development.allowUnitInquiries === false ? 'lg:col-span-12' : 'lg:col-span-6'}>
          <SectionIntro
            tone="night"
            eyebrow={t('story.cta.eyebrow', 'Get in touch')}
            title={t('story.cta.title', { accent: ACCENT, name: development.name, defaultValue: 'Find your {{accent}} in {{name}}' })}
            accent={t('story.cta.accent', 'new home')}
            titleId="contact-heading"
            lead={t('story.cta.lead', 'Browse the homes that are still available, or talk to the sales team. They will gladly answer every question about the residence.')}
          />
          <Reveal delay={0.15} className="mt-10">
            <button
              type="button"
              onClick={onViewHomes}
              className="group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              {t('immersive.cta', 'View apartments')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
            </button>
            <SalesContactCard contact={development.contact} website={development.website} />
          </Reveal>
        </div>
        {development.allowUnitInquiries !== false && (
          <Reveal delay={0.2} className="lg:col-span-6">
            <ResidenceInquiryForm slug={development.slug} name={development.name} types={types} phone={development.contact?.phone} />
          </Reveal>
        )}
      </div>
    </section>
  );
};
