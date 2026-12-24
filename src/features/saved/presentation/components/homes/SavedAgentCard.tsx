import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { Agent } from '@/src/shared/types/models';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';
import StarRating from '@/src/shared/components/ui/StarRating';

/** One saved agent: photo, name, agency, rating, experience and specialities. */
const SavedAgentCard: React.FC<{ agent: Agent; onOpen: (agent: Agent) => void }> = ({ agent, onOpen }) => {
  const { t } = useTranslation('agents');
  return (
    <div
      onClick={() => onOpen(agent)}
      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden border border-gray-100 group"
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-100">
            {agent.avatarUrl ? (
              <img
                src={optimizeImageUrl(agent.avatarUrl, { width: 128 }) || agent.avatarUrl}
                alt={agent.name}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <DefaultAvatar gender={agent.gender} seed={agent.agentId || agent.id || agent.name} avatarOptions={agent.avatarOptions} show3d />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 text-lg truncate group-hover:text-blue-600 transition-colors">
              {agent.name}
            </h3>
            {agent.agencyName && agent.agencyName !== 'Independent Agent' && (
              <p className="text-sm text-gray-500 truncate">{agent.agencyName}</p>
            )}
            <div className="flex items-center gap-2 mt-1">
              <StarRating rating={agent.rating || 0} className="h-4 w-4" />
              <span className="text-sm text-gray-500">
                ({agent.totalReviews || 0} {t('agents:card.reviews')})
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4 text-sm text-gray-600">
          {agent.yearsOfExperience && (
            <span>{agent.yearsOfExperience} {t('agents:card.years')}</span>
          )}
          {agent.propertiesSold > 0 && (
            <span>{agent.propertiesSold} {t('agents:card.sales')}</span>
          )}
          {agent.city && (
            <span className="truncate">{agent.city}</span>
          )}
        </div>

        {agent.specializations && agent.specializations.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {agent.specializations.slice(0, 3).map((spec, i) => (
              <span key={i} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded-full">
                {spec}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedAgentCard;
