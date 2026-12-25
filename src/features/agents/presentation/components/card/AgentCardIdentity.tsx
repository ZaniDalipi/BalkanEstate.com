import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import StarRating from '@/src/shared/components/ui/StarRating';
import { SoftIcon } from '@/src/shared/illustrations';
import { cn } from '@/src/shared/utils/cn';
import { agentLocation } from '../../../domain/agentCard';
import { AgentAvatar } from './AgentAvatar';

/** The photo (popping out of the frame on hover), name, specialty, place, rating and tags. */
export const AgentCardIdentity: React.FC<{ agent: Agent }> = ({ agent }) => {
  const { t } = useTranslation(['agents', 'common']);
  const primarySpecialization = agent.specializations?.[0] || null;
  const testimonialCount = agent.testimonials?.length || 0;
  return (
    <>
      <div className="mb-4 flex justify-center relative z-20" style={{ marginTop: '-8px' }}>
        <div className="relative transition-transform duration-500 ease-out group-hover:scale-[1.25] ">
          {/* Shadow underneath for floating effect */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-16 h-4 bg-black/10 rounded-full blur-md transition-all duration-500 group-hover:w-12 group-hover:bg-black/15 group-hover:-bottom-4" />
          <div className="h-24 w-24 overflow-hidden rounded-full bg-white p-1 shadow-[4px_4px_10px_rgba(0,0,0,0.12),-4px_-4px_10px_rgba(255,255,255,0.9)] transition-all duration-500 group-hover:shadow-[6px_8px_20px_rgba(0,0,0,0.2),-4px_-4px_12px_rgba(255,255,255,1)]">
            <div className="relative w-full h-full rounded-full overflow-hidden">
              <AgentAvatar agent={agent} />
            </div>
          </div>
          {/* Glow ring on hover */}
        </div>
      </div>

      {/* Name & role */}
      <div className="text-center transition-transform duration-300 ">
        <h3 className="text-lg font-semibold text-gray-900 transition-colors duration-300 group-hover:text-blue-600">
          {agent.name}
        </h3>
        {primarySpecialization && (
          <p className="mt-1 text-sm text-gray-500 transition-colors duration-300 group-hover:text-gray-700">
            {primarySpecialization}
          </p>
        )}
      </div>

      {/* Location */}
      {(agent.address || agent.city || agent.country || agent.serviceAreas?.[0] || agent.officeAddress) && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0 transition-transform duration-300 " />
          <p className="text-xs font-medium text-gray-500 group-hover:text-blue-600 transition-colors duration-300 truncate max-w-[200px]">
            {agentLocation(agent)}
          </p>
        </div>
      )}

      {/* Rating */}
      <div className="flex items-center justify-center gap-2 mt-3">
        <StarRating rating={agent.rating} className="w-4 h-4" />
        {agent.rating > 0 ? (
          <span className="text-sm font-semibold text-gray-800">{agent.rating.toFixed(1)}</span>
        ) : null}
        <span className="text-xs text-gray-400">
          ({testimonialCount} {testimonialCount === 1 ? t('agents:card.review') : t('agents:card.reviews')})
        </span>
      </div>

      {/* Tags */}
      <div className="mt-3 flex justify-center gap-2 flex-wrap">
        {agent.specializations?.slice(0, 2).map((spec, i) => (
          <span
            key={i}
            className={cn(
              'inline-block rounded-full bg-white px-3 py-1 text-xs font-medium',
              'shadow-[2px_2px_4px_rgba(0,0,0,0.04),-2px_-2px_4px_rgba(255,255,255,0.8)]',
              'transition-all duration-300 ',
              i === 0
                ? 'text-blue-600 group-hover:bg-blue-50 group-hover:shadow-[0_0_8px_rgba(59,130,246,0.2)]'
                : 'text-gray-600 group-hover:bg-gray-50'
            )}
          >
            {spec}
          </span>
        ))}
        {(agent.specializations?.length || 0) > 2 && (
          <span className="inline-block rounded-full bg-white px-2 py-1 text-xs text-gray-400 shadow-[2px_2px_4px_rgba(0,0,0,0.04),-2px_-2px_4px_rgba(255,255,255,0.8)]">
            +{(agent.specializations?.length || 0) - 2}
          </span>
        )}
      </div>
    </>
  );
};
