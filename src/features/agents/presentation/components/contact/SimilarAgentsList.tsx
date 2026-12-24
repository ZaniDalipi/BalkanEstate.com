import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { ChevronRightIcon } from '@/src/shared/icons';
import StarRating from '@/src/shared/components/ui/StarRating';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  agent: Agent;
  isAgencyAgent: string | false | undefined;
  similarAgents: Agent[];
  loading: boolean;
  onSelectSimilarAgent: (agent: Agent) => void;
  onViewMoreAgents: () => void;
}

/** Colleagues from the same agency (or agents nearby): shimmering rows while loading, then up to four. */
const SimilarAgentsList: React.FC<Props> = ({ agent, isAgencyAgent, similarAgents, loading, onSelectSimilarAgent, onViewMoreAgents }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <SoftIcon name="users" className="w-7 h-7 flex-shrink-0" />
            {isAgencyAgent ? t('profilePage.similarAgents.fromSameAgency') : t('profilePage.similarAgents.otherInArea')}
        </h3>
        {loading ? (
            <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 p-3 ">
                        <div className="w-12 h-12 rounded-full bg-gray-200" />
                        <div className="flex-1">
                            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                            <div className="h-3 bg-gray-200 rounded w-1/2" />
                        </div>
                    </div>
                ))}
            </div>
        ) : similarAgents.length > 0 ? (
            <div className="space-y-2">
                {similarAgents.map((similarAgent, index) => (
                    <div
                        key={similarAgent.id}
                        onClick={() => onSelectSimilarAgent(similarAgent)}
                        className="group flex items-center gap-3 p-3 hover:bg-blue-50 rounded-xl transition-all duration-300 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-[0.98]"
                        style={{ animationDelay: `${index * 80}ms` }}
                    >
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm transition-shadow duration-300 group-hover:shadow-md group-hover:border-blue-200">
                            <UserAvatar src={similarAgent.avatarUrl} alt={similarAgent.name} gender={similarAgent.gender} seed={similarAgent.userId || similarAgent.agentId || similarAgent.name} avatarOptions={similarAgent.avatarOptions} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 truncate">{similarAgent.name}</p>
                            <div className="flex items-center gap-1">
                                <StarRating rating={similarAgent.rating || 0} />
                                <span className="text-sm text-gray-600">
                                    {(similarAgent.rating || 0).toFixed(1)} ({similarAgent.totalReviews || similarAgent.testimonials?.length || 0})
                                </span>
                            </div>
                            <p className="text-xs text-gray-500 truncate">
                                {similarAgent.agencyName || `${similarAgent.city || ''}, ${similarAgent.country || ''}`}
                            </p>
                        </div>
                        <ChevronRightIcon className="w-5 h-5 text-gray-400 transition-all duration-300 group-hover:text-blue-500 group-hover:translate-x-1" />
                    </div>
                ))}
            </div>
        ) : (
            <div className="text-center py-6">
                <SoftIcon name="users" className="block w-12 h-12 mx-auto mb-2" />
                <p className="text-gray-600 font-medium">{t('profilePage.similarAgents.noSimilarAgents')}</p>
            </div>
        )}
        <button
            onClick={onViewMoreAgents}
            className="w-full mt-4 text-center text-blue-600 hover:text-blue-700 font-semibold text-sm py-2"
        >
            {agent.city ? t('profilePage.similarAgents.viewMoreIn', { city: agent.city }) : t('profilePage.similarAgents.viewMoreGeneric')}
        </button>
    </div>
  );
};

export default SimilarAgentsList;
