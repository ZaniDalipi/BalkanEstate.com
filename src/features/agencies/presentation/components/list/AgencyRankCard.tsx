import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { ChevronRightIcon } from '@/constants';
import type { AgencyDetail as Agency } from '../../../domain/agencyTypes';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { MagneticTiltCard } from '@/src/features/business-directory';
import { SoftIcon } from '@/src/shared/illustrations';
import { presetGradientCss } from '../../../domain/agencyGradient';
import { calcAgencyScore } from '../../../domain/agencyScoring';
import { rankBannerCss, rankMedal } from '../../../domain/agencyDirectory';

interface Props {
  agency: Agency;
  /** Its place in the list (0-based): medals for the first three, a rank badge for the top ten. */
  index: number;
  isCompact?: boolean;
}

/** One agency in the directory: banner, rank and score, logo, figures; opens its page. */
const AgencyRankCard: React.FC<Props> = ({ agency, index, isCompact = false }) => {
  const { t } = useTranslation(['agents']);
  const medal = rankMedal(index);
  const logoSize = isCompact ? 56 : 80;
  const score = calcAgencyScore(agency);

  return (
    <MagneticTiltCard tiltMax={6} glareOpacity={0.12} className="group">
      <div
        onClick={() => navigate(paths.agencyOf(agency), { state: { agency } })}
        className="relative bg-white rounded-2xl sm:rounded-3xl shadow-lg hover:shadow-2xl transition-shadow duration-500 cursor-pointer overflow-hidden border border-gray-100/80 hover:border-primary/30"
        data-pressable
      >
        {/* Shine sweep on hover */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl sm:rounded-3xl">
          <div className="absolute inset-y-0 -left-full w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-12 -translate-x-full group-hover:translate-x-[500%] transition-transform duration-700 ease-in-out" />
        </div>

        {/* Top banner */}
        <div
          className="h-24 sm:h-28 relative overflow-hidden"
          style={!agency.coverImage ? { backgroundImage: presetGradientCss(agency.coverGradient) || rankBannerCss(index) } : undefined}
        >
          {agency.coverImage && (
            <img
              src={optimizeImageUrl(agency.coverImage, { width: 640 }) || agency.coverImage}
              alt={`${agency.name} banner`}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
              draggable={false}
            />
          )}
          {agency.coverImage && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
          )}
          {!agency.coverImage && (
            <div className="absolute inset-0 opacity-10">
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <pattern id={`grid-${agency._id}`} width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
                </pattern>
                <rect width="100%" height="100%" fill={`url(#grid-${agency._id})`}/>
              </svg>
            </div>
          )}

          {/* Score badge — top left */}
          <div className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 bg-black/40 backdrop-blur-sm rounded-lg border border-white/20">
            <SoftIcon name="trophy" className="w-4 h-4" />
            <span className="text-white text-xs font-bold">{score} pts</span>
          </div>

          {/* Rank badge — top right */}
          {index < 10 && (
            <div className="absolute top-3 right-3 px-2.5 py-1 bg-white/20 backdrop-blur-sm rounded-lg text-white text-xs font-bold flex items-center gap-1 border border-white/30">
              {medal && <SoftIcon name={medal} className="w-4 h-4" />}
              <span>#{index + 1}</span>
            </div>
          )}

          {/* Featured badge replaces score if featured */}
          {agency.isFeatured && (
            <div className="absolute top-3 left-3 px-2.5 py-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-lg text-white text-xs font-bold flex items-center gap-1 shadow-lg">
              <SoftIcon name="sparkles" className="w-4 h-4 flex-shrink-0" />
              <span>{t('agencies.featured')}</span>
            </div>
          )}

          {/* Hover quick-contact overlay */}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 p-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
            {agency.phone && (
              <a
                href={`tel:${agency.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-primary hover:text-white transition-all shadow-md hover:scale-110"
                aria-label={t('agencies.call')}
              >
                <SoftIcon name="phone" className="w-6 h-6" />
              </a>
            )}
            {agency.email && (
              <a
                href={`mailto:${agency.email}`}
                onClick={(e) => e.stopPropagation()}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-primary hover:text-white transition-all shadow-md hover:scale-110"
                aria-label={t('agencies.email')}
              >
                <SoftIcon name="envelope" className="w-6 h-6" />
              </a>
            )}
          </div>
        </div>

        {/* Logo — overlapping banner */}
        <div className="relative px-4 sm:px-5 -mt-10 sm:-mt-12 mb-3">
          <div
            className="relative rounded-xl sm:rounded-2xl bg-white overflow-hidden border-4 border-white shadow-xl group-hover:shadow-2xl group-hover:scale-105 transition-all duration-300 mx-auto sm:mx-0"
            style={{ width: `${logoSize}px`, height: `${logoSize}px`, minWidth: `${logoSize}px`, minHeight: `${logoSize}px` }}
          >
            {agency.logo ? (
              <img src={optimizeImageUrl(agency.logo, { width: 240 }) || agency.logo} alt={agency.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" draggable={false} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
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
          <button className="w-full py-2.5 bg-gradient-to-r from-primary to-blue-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.98] group-hover:shadow-primary/30">
            {t('agencies.view')}
            <ChevronRightIcon className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </MagneticTiltCard>
  );
};

export default AgencyRankCard;
