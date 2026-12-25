import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { formatPrice } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { agentPriceRange, isAgencyMember } from '../../../domain/agentCard';

interface Props { agent: Agent; performanceScore: number; onAgencyClick: (e: React.MouseEvent) => void }

/** Price range, sales, active listings, and the agency (a link) or, without one, the score. */
export const AgentCardStats: React.FC<Props> = ({ agent, performanceScore, onAgencyClick }) => {
  const { t } = useTranslation(['agents', 'common']);
  const priceRange = agentPriceRange(agent);
  return (
    <div className="grid grid-cols-2 gap-2">
      {/* Price range */}
      <div className="rounded-2xl bg-white p-3 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.04),inset_-2px_-2px_4px_rgba(255,255,255,0.8)] transition-all duration-300 group-hover:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.03),inset_-1px_-1px_2px_rgba(255,255,255,0.6)]">
        <div className="flex items-center gap-1.5 mb-1">
          <SoftIcon name="cash" className="w-5 h-5 flex-shrink-0" />
          <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{t('agents:card.priceRange')}</span>
        </div>
        <p className="text-xs font-bold text-blue-700 truncate">{priceRange ? `${formatPrice(priceRange.min, '')} - ${formatPrice(priceRange.max, '')}` : t('agents:card.contactForPricing')}</p>
      </div>

      {/* Sales */}
      <div className="rounded-2xl bg-white p-3 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.04),inset_-2px_-2px_4px_rgba(255,255,255,0.8)] transition-all duration-300 group-hover:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.03),inset_-1px_-1px_2px_rgba(255,255,255,0.6)]">
        <div className="flex items-center gap-1.5 mb-1">
          <SoftIcon name="home" className="w-5 h-5 flex-shrink-0" />
          <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{t('agents:card.sales')}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-lg font-bold text-gray-900">{agent.propertiesSold}</span>
          <span className="text-[10px] text-blue-500 font-semibold">+{Math.floor(agent.propertiesSold * 0.3)}%</span>
        </div>
      </div>

      {/* Active listings */}
      <div className="rounded-2xl bg-white p-3 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.04),inset_-2px_-2px_4px_rgba(255,255,255,0.8)] transition-all duration-300 group-hover:shadow-[inset_1px_1px_2px_rgba(0,0,0,0.03),inset_-1px_-1px_2px_rgba(255,255,255,0.6)]">
        <div className="flex items-center gap-1.5 mb-1">
          <SoftIcon name="clipboard" className="w-5 h-5 flex-shrink-0" />
          <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{t('agents:card.active')}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-lg font-bold text-gray-900">{agent.activeListings || 0}</span>
          <span className="text-[10px] text-blue-500 font-semibold">
            {(agent.activeListings || 0) > 5 ? t('agents:card.hot') : t('agents:card.available')}
          </span>
        </div>
      </div>

      {/* Agency badge or performance mini */}
      {isAgencyMember(agent) ? (
        <button
          onClick={onAgencyClick}
          className="rounded-2xl bg-white p-3 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.04),inset_-2px_-2px_4px_rgba(255,255,255,0.8)] transition-all duration-300 hover:shadow-[1px_1px_3px_rgba(0,0,0,0.04),-1px_-1px_3px_rgba(255,255,255,0.6)] hover:scale-[0.97] active:scale-95 text-left"
        >
          <div className="flex items-center gap-1.5 mb-1">
            {agent.agencyLogo ? (
              <div className="w-4 h-4 rounded overflow-hidden flex-shrink-0">
                <img
                  src={optimizeImageUrl(agent.agencyLogo, { width: 40, quality: 'auto', crop: 'fill' })}
                  alt={`${agent.agencyName} logo`}
                  loading="lazy"
                  decoding="async"
                  width={16}
                  height={16}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <SoftIcon name="building" className="w-5 h-5 flex-shrink-0" />
            )}
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{t('agents:card.agencyRates')}</span>
          </div>
          <p className="text-xs font-bold text-gray-800 truncate">{agent.agencyName}</p>
        </button>
      ) : (
        <div className="rounded-2xl bg-white p-3 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.04),inset_-2px_-2px_4px_rgba(255,255,255,0.8)]">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{t('agents:card.performanceScore')}</span>
          </div>
          <p className="text-xs font-bold text-blue-700">{performanceScore} pts</p>
        </div>
      )}
    </div>
  );
};
