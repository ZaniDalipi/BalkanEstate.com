import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import AgencyLogoFrame from './AgencyLogoFrame';
import ShareFavouriteActions from './ShareFavouriteActions';

interface HeroIdentityProps {
  agency: AgencyDetail;
  logo: React.ComponentProps<typeof AgencyLogoFrame>;
  share: Omit<React.ComponentProps<typeof ShareFavouriteActions>, 'agency'>;
  dimmed: boolean;
}

const Stat: React.FC<{ value: React.ReactNode; label: string }> = ({ value, label }) => (
  <div className="text-center">
    {value}
    <p className="text-xs md:text-sm text-white/60 font-medium uppercase tracking-wider">{label}</p>
  </div>
);
const Divider = () => <div className="w-px h-8 bg-white/20"></div>;
const BIG = 'text-2xl md:text-3xl font-bold text-white';

/** The agency's logo, name, place, save/share and headline numbers, centred on the banner. */
const HeroIdentity: React.FC<HeroIdentityProps> = ({ agency, logo, share, dimmed }) => {
  const t = useAgencyT();
  return (
    <div className={`relative z-10 flex flex-col items-center justify-center min-h-[28rem] md:min-h-[32rem] landscape:min-h-[20rem] px-4 pt-24 pb-20 landscape:pt-16 landscape:pb-10 ${dimmed ? 'pointer-events-none opacity-30' : ''}`}>
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-primary/50 to-blue-500/50 rounded-2xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-500"></div>
        <AgencyLogoFrame {...logo} />
        {agency.isFeatured && (
          <div className="absolute -top-7 -right-2 z-[60] bg-gradient-to-r from-amber-400 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-xl flex items-center gap-1 whitespace-nowrap">
            <SoftIcon name="star" className="w-4 h-4 flex-shrink-0" />
            {t('common.featured')}
          </div>
        )}
      </div>

      <h1 className="mt-8 text-3xl md:text-4xl lg:text-5xl font-bold text-white text-center tracking-tight landscape:text-2xl">{agency.name}</h1>

      <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
        <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
        <span className="text-white/90 font-medium text-sm">{agency.city}, {agency.country}</span>
      </div>

      <ShareFavouriteActions agency={agency} {...share} />

      <div className="mt-6 flex items-center gap-6 md:gap-8">
        <Stat value={<p className={BIG}>{share.listingsCount}</p>} label={t('agencyDetails:stats.totalListings')} />
        <Divider />
        <Stat value={<p className={BIG}>{agency.totalAgents}</p>} label={t('agencyDetails:stats.totalAgents')} />
        <Divider />
        <Stat
          value={(
            <div className="flex items-center justify-center gap-1">
              <SoftIcon name="star" className="w-7 h-7 flex-shrink-0" />
              <p className={BIG}>{agency.rating?.toFixed(1) || 'N/A'}</p>
            </div>
          )}
          label={t('agencyDetails:stats.rating')}
        />
      </div>
    </div>
  );
};

export default HeroIdentity;
