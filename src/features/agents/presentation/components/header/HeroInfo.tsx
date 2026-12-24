import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { ChevronRightIcon, StarIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { AgentStats } from '../../../domain/agentProfile';

interface Props {
  agent: Agent;
  stats: AgentStats;
  activeCount: number;
  isAgencyAgent: string | false | undefined;
  onAgencyClick: () => void;
}

/** The agent's name (a link to their canonical profile URL), agency, place, rating and three figures. */
const HeroInfo: React.FC<Props> = ({ agent, stats, activeCount, isAgencyAgent, onAgencyClick }) => {
  const { t } = useTranslation(['agents']);
  const agentIdentifier = agent.agentId || agent.id;
  const handleNameClick = () => {
    if (agentIdentifier) navigate(paths.agent(String(agentIdentifier)), { replace: true });
  };
  return (
    <div className="flex-1 text-center lg:text-left">
        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
            <button
                onClick={handleNameClick}
                className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 hover:text-blue-600 transition-colors duration-200 text-left hover:underline"
                title={t('agents:ui.agentProfileHeader.viewProfile', 'View profile')}
            >
                <h1 className="inline">{agent.name}</h1>
            </button>
            {stats.rating >= 4.5 && (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 bg-orange-100 text-orange-700 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-semibold">
                    <SoftIcon name="flame" className="w-4 h-4 sm:w-5 sm:h-5" />
                    {t('profilePage.badges.topAgent')}
                </span>
            )}
        </div>

        {/* Agency Tag */}
        {isAgencyAgent && (
            <button
                onClick={onAgencyClick}
                className="inline-flex items-center gap-1.5 sm:gap-2 text-gray-600 hover:text-gray-900 mb-2 sm:mb-3 transition-colors text-sm sm:text-base"
            >
                <SoftIcon name="building" className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="font-medium">{agent.agencyName}</span>
                <ChevronRightIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            </button>
        )}

        {/* Location */}
        {(agent.city || agent.country) && (
            <div className="flex items-center justify-center lg:justify-start gap-1.5 sm:gap-2 mb-3 sm:mb-4 lg:mb-6 text-gray-600">
                <SoftIcon name="pin" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                <span className="text-sm sm:text-base lg:text-lg">{[agent.city, agent.country].filter(Boolean).join(', ')}</span>
            </div>
        )}

        {/* Rating */}
        <div className="flex items-center justify-center lg:justify-start gap-2 sm:gap-3 mb-3 sm:mb-4 lg:mb-6">
            <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon
                            key={star}
                            className={`w-4 h-4 sm:w-5 sm:h-5 ${star <= Math.round(stats.rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`}
                        />
                    ))}
                </div>
                <span className="text-base sm:text-lg lg:text-xl font-bold text-gray-900">{stats.rating.toFixed(1)}</span>
                <span className="text-gray-500 text-xs sm:text-sm">({stats.reviews} {t('profilePage.stats.reviews')})</span>
            </div>
        </div>

        {/* Quick Stats - Horizontal pills - Compact on mobile */}
        <div className="flex flex-wrap justify-center lg:justify-start gap-2 sm:gap-3">
            <div className="bg-blue-50 border border-blue-100 px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl">
                <span className="text-lg sm:text-2xl font-bold text-blue-700">{stats.totalSales}</span>
                <span className="text-blue-600/80 ml-1.5 sm:ml-2 text-xs sm:text-sm font-medium">{t('profilePage.stats.propertiesSold')}</span>
            </div>
            <div className="bg-green-50 border border-green-100 px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl">
                <span className="text-lg sm:text-2xl font-bold text-green-700">{stats.yearsExperience}+</span>
                <span className="text-green-600/80 ml-1.5 sm:ml-2 text-xs sm:text-sm font-medium">{t('profilePage.stats.yearsExperience')}</span>
            </div>
            <div className="bg-purple-50 border border-purple-100 px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl">
                <span className="text-lg sm:text-2xl font-bold text-purple-700">{activeCount}</span>
                <span className="text-purple-600/80 ml-1.5 sm:ml-2 text-xs sm:text-sm font-medium">{t('profilePage.stats.activeListings')}</span>
            </div>
        </div>
    </div>
  );
};

export default HeroInfo;
