import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/types';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { BuildingOfficeIcon, ChevronRightIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  agency: Agency;
  gradient: string;
  onVisitAgency?: () => void;
  /** `sidebar` in the side column; `hero` floats beside the agent in the header (stronger frame). */
  variant?: 'sidebar' | 'hero';
}

const FRAME = {
  sidebar: 'bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden mb-6',
  hero: 'bg-white rounded-xl sm:rounded-2xl border sm:border-2 border-gray-200 shadow-md sm:shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300',
};

/** The agency the agent belongs to: logo, name, agents, listings, city, and a link to its page. */
const AgencyMembershipCard: React.FC<Props> = ({ agency, gradient, onVisitAgency, variant = 'sidebar' }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className={FRAME[variant]}>
        {/* Agency Header with Gradient */}
        <div className={`${gradient} p-4 sm:p-6 text-white relative overflow-hidden`}>
            <div className="absolute inset-0 bg-black/10" />
            <div className="relative z-10">
                <div className={`flex items-center gap-2.5 sm:gap-3${variant === 'hero' ? ' mb-2 sm:mb-3' : ''}`}>
                    <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg overflow-hidden">
                        {agency.logo ? (
                            <img
                                src={optimizeImageUrl(agency.logo, { width: 128 }) || agency.logo}
                                alt={agency.name}
                                loading="lazy"
                                decoding="async"
                                className="w-8 h-8 sm:w-12 sm:h-12 object-contain rounded-md sm:rounded-lg"
                            />
                        ) : (
                            <SoftIcon name="building" className="w-8 h-8 sm:w-11 sm:h-11" />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] sm:text-xs font-medium text-white/80 mb-0.5 sm:mb-1">{t('profilePage.agencyCard.memberOf')}</p>
                        <h3 className="text-sm sm:text-lg font-bold text-white truncate">{agency.name}</h3>
                    </div>
                </div>
            </div>
        </div>

        {/* Agency Stats */}
        <div className="p-3 sm:p-5 bg-gradient-to-b from-gray-50 to-white">
            <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="bg-white rounded-lg sm:rounded-xl p-2 sm:p-3 border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                        <SoftIcon name="users" className="w-5 h-5 sm:w-6 sm:h-6" />
                        <span className="text-[10px] sm:text-xs text-gray-600 font-medium">{t('profilePage.agencyCard.agents')}</span>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{agency.totalAgents || 0}</p>
                </div>
                <div className="bg-white rounded-lg sm:rounded-xl p-2 sm:p-3 border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                        <SoftIcon name="home" className="w-5 h-5 sm:w-6 sm:h-6" />
                        <span className="text-[10px] sm:text-xs text-gray-600 font-medium">{t('profilePage.agencyCard.properties')}</span>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{agency.totalProperties || 0}</p>
                </div>
            </div>

            {/* Location */}
            {agency.city && (
                <div className="flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-4 text-gray-600 bg-white rounded-lg p-2 sm:p-3 border border-gray-200">
                    <SoftIcon name="pin" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                    <span className="text-xs sm:text-sm truncate">{agency.city}, {agency.country}</span>
                </div>
            )}

            {/* Visit Agency Button */}
            <button
                onClick={onVisitAgency}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-2.5 sm:py-3.5 px-3 sm:px-4 rounded-lg sm:rounded-xl transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-1.5 sm:gap-2 group text-sm sm:text-base"
            >
                <BuildingOfficeIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>{t('profilePage.agencyCard.visitAgency')}</span>
                <ChevronRightIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
            </button>
        </div>
    </div>
  );
};

export default AgencyMembershipCard;
