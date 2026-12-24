import React from 'react';
import { ArrowLeftIcon } from '@/src/shared/icons';
import { Breadcrumbs, generateAgencyBreadcrumbs } from '@/src/shared/components/seo';
import { goBack } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import CustomizeMenu from './CustomizeMenu';
import GlobalNavActions from './GlobalNavActions';

interface HeroTopBarProps {
  agency: AgencyDetail;
  slug: string;
  /** The admins' customize menu, when the viewer is one. */
  customize: React.ComponentProps<typeof CustomizeMenu> | null;
  dimmed: boolean;
}

/** Back (to where the agency was opened from, else the agency list), breadcrumbs and the actions on the right. */
const HeroTopBar: React.FC<HeroTopBarProps> = ({ agency, slug, customize, dimmed }) => {
  const t = useAgencyT();
  return (
    <div className={`absolute top-0 left-0 right-0 z-20 px-4 md:px-6 py-4 ${dimmed ? 'pointer-events-none opacity-30' : ''}`}>
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-2">
          <button
            onClick={() => goBack(paths.agencies())}
            className="inline-flex items-center gap-2 text-white/90 font-medium px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 transition-all duration-300 w-fit"
            aria-label={t('navigation.backToAgencies')}
          >
            <ArrowLeftIcon className="w-4 h-4" />
            {t('navigation.back')}
          </button>
          <div className="ml-1 hidden sm:block">
            <Breadcrumbs
              items={generateAgencyBreadcrumbs({ slug, name: agency.name, country: agency.country })}
              className="text-white/70 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {customize && <CustomizeMenu {...customize} />}
          <GlobalNavActions />
        </div>
      </div>
    </div>
  );
};

export default HeroTopBar;
