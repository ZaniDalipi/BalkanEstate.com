import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { ChevronRightIcon } from '@/src/shared/icons';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { MagneticTiltCard } from '@/src/features/business-directory';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Agency } from '@/src/shared/types';
import AgencyCardBanner from './AgencyCardBanner';

interface AgencyCardProps {
  agency: Agency;
  /** Its place in the list, from 0. */
  index: number;
  isCompact?: boolean;
}

const AgencyCard: React.FC<AgencyCardProps> = ({ agency, index, isCompact = false }) => {
  const { t } = useTranslation('agents');
  const logoSize = isCompact ? 56 : 80;

  return (
    <MagneticTiltCard tiltMax={6} glareOpacity={0.12} className="group">
        <div
          onClick={() => navigate(paths.agencyOf(agency), { state: { agency } })}
          className="relative bg-white rounded-2xl sm:rounded-2xl shadow-lg hover:shadow-2xl transition-shadow duration-500 cursor-pointer overflow-hidden border border-gray-100/80 hover:border-primary/30"
          data-pressable
        >
          {/* Shine sweep on hover */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl sm:rounded-2xl">
            <div className="absolute inset-y-0 -left-full w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-12 -translate-x-full group-hover:translate-x-[500%] transition-transform duration-700 ease-in-out" />
          </div>

          <AgencyCardBanner agency={agency} index={index} />

        {/* Logo — overlapping banner */}
          <div className="relative px-4 sm:px-5 -mt-10 sm:-mt-12 mb-3">
            <div
              className="relative rounded-xl sm:rounded-2xl bg-white overflow-hidden border-4 border-white shadow-xl group-hover:shadow-2xl transition-all duration-300 mx-auto sm:mx-0"
              style={{ width: `${logoSize}px`, height: `${logoSize}px`, minWidth: `${logoSize}px`, minHeight: `${logoSize}px` }}
            >
              {agency.logo ? (
                <img src={optimizeImageUrl(agency.logo, { width: 240 }) || agency.logo} alt={agency.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" draggable={false} />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-primary/10">
                  <SoftIcon name="building" className="w-10 h-10 sm:w-12 sm:h-12" />
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="px-4 sm:px-5 pb-4 sm:pb-5">
            <div className="mb-4">
              <h3 className={`${isCompact ? 'text-base' : 'text-lg sm:text-xl'} font-bold text-gray-900 group-hover:text-primary transition-colors mb-1 line-clamp-1`}>
                {agency.name}
              </h3>
              <div className="flex items-center gap-1.5 text-gray-500">
                <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm truncate">{agency.city}, {agency.country}</span>
              </div>
            </div>

            {/* Stats row */}
            <div className="flex items-center justify-between bg-gray-50 group-hover:bg-primary/5 rounded-xl p-3 mb-4 transition-colors duration-300">
              <div className="text-center flex-1">
                <div className="text-lg sm:text-xl font-bold text-primary">{agency.totalProperties || 0}</div>
                <div className="text-[10px] text-gray-500 font-medium uppercase">{t('agencies.properties')}</div>
              </div>
              <div className="w-px h-8 bg-gray-200" />
              <div className="text-center flex-1">
                <div className="text-lg sm:text-xl font-bold text-emerald-600">{agency.totalAgents || 0}</div>
                <div className="text-[10px] text-gray-500 font-medium uppercase">{t('agencies.agents')}</div>
              </div>
              <div className="w-px h-8 bg-gray-200" />
              <div className="text-center flex-1">
                <div className="text-lg sm:text-xl font-bold text-violet-600">{agency.yearsInBusiness || 0}+</div>
                <div className="text-[10px] text-gray-500 font-medium uppercase">{t('agencies.years')}</div>
              </div>
            </div>

            {/* View button */}
            <button className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.98] ">
              {t('agencies.view')}
              <ChevronRightIcon className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </MagneticTiltCard>
  );
};

export default AgencyCard;
