import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import {
  AGENT_EXPERIENCE,
  AGENT_PRICES,
  AGENT_RATINGS,
  AGENT_SPECIALIZATIONS,
  NO_AGENT_FILTERS,
  activeAgentFilters,
  type AgentSearch,
  type AgentSearchChange,
  type AgentSpecialization,
} from '../../domain/agentSearch';

interface AgentFilterPanelProps {
  search: AgentSearch;
  update: (change: AgentSearchChange) => void;
}

/** The agent filters; each choice goes to the link at once. */
const AgentFilterPanel: React.FC<AgentFilterPanelProps> = ({ search, update }) => {
  const { t } = useTranslation('agents');
  const toggle = (type: AgentSpecialization) => {
    const chosen = search.specialization;
    update({ specialization: chosen.includes(type) ? chosen.filter((other) => other !== type) : [...chosen, type] });
  };

  return (
    <div className="border-t border-gray-200 pt-4 space-y-4 animate-fade-in-up">
      {/* Licensed Only Toggle */}
      <label className="flex items-center gap-3 cursor-pointer select-none group">
        <div className="relative">
          <input
            type="checkbox"
            checked={search.licensed}
            onChange={(e) => update({ licensed: e.target.checked })}
            className="sr-only peer"
          />
          <div className="w-10 h-5 bg-gray-200 rounded-full peer-checked:bg-emerald-500 transition-colors duration-200" />
          <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 peer-checked:translate-x-5" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700 group-hover:text-gray-900 transition-colors">
            {t('agents:filters.licensedOnly', 'Licensed Agents Only')}
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-wide">
            <SoftIcon name="shield" className="w-4 h-4" />
            {t('agents:filters.verified', 'Verified')}
          </span>
        </div>
      </label>

      {/* Property Types */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">{t('agents:filters.specialization')}</label>
        <div className="flex flex-wrap gap-2">
          {AGENT_SPECIALIZATIONS.map(({ value: type, label }) => (
            <button
              key={type}
              aria-pressed={search.specialization.includes(type)}
            onClick={() => toggle(type)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                search.specialization.includes(type)
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {t(`agents:filters.types.${label}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Rating Filter */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">{t('agents:filters.minimumRating')}</label>
          <select
            aria-label={t('agents:filters.minimumRating')}
          value={search.minRating ?? 0}
            onChange={(e) => update({ minRating: AGENT_RATINGS.find((rating) => rating === Number(e.target.value)) ?? null })}
            className="select-chevron min-h-11 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="0">{t('agents:filters.anyRating')}</option>
            <option value="3">{t('agents:filters.stars', { count: 3 })}</option>
            <option value="4">{t('agents:filters.stars', { count: 4 })}</option>
            <option value="4.5">{t('agents:filters.stars', { count: 4.5 })}</option>
          </select>
        </div>

        {/* Experience Filter */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">{t('agents:filters.experience')}</label>
          <select
            aria-label={t('agents:filters.experience')}
          value={search.minExperience ?? 0}
            onChange={(e) => update({ minExperience: AGENT_EXPERIENCE.find((years) => years === Number(e.target.value)) ?? null })}
            className="select-chevron min-h-11 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="0">{t('agents:filters.anyExperience')}</option>
            <option value="1">{t('agents:filters.yearsPlus', { count: 1 })}</option>
            <option value="3">{t('agents:filters.yearsPlus', { count: 3 })}</option>
            <option value="5">{t('agents:filters.yearsPlus', { count: 5 })}</option>
            <option value="10">{t('agents:filters.yearsPlus', { count: 10 })}</option>
          </select>
        </div>

        {/* Price Range Filter */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">{t('agents:filters.priceRangeFocus')}</label>
          <select
            aria-label={t('agents:filters.priceRangeFocus')}
          value={search.price ?? 'all'}
            onChange={(e) => update({ price: AGENT_PRICES.find((price) => price === e.target.value) ?? null })}
            className="select-chevron min-h-11 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="all">{t('agents:filters.allPriceRanges')}</option>
            <option value="affordable">{t('agents:filters.affordable')}</option>
            <option value="mid">{t('agents:filters.midRange')}</option>
            <option value="luxury">{t('agents:filters.luxury')}</option>
          </select>
        </div>
      </div>

      {/* Clear Filters Button */}
      {activeAgentFilters(search) > 0 && (
        <div className="pt-2">
          <button
            onClick={() => update(NO_AGENT_FILTERS)}
            className="text-sm text-primary hover:text-primary-dark font-medium"
          >
            {t('agents:filters.clearAllFilters')}
          </button>
        </div>
      )}
    </div>
  );
};

export default AgentFilterPanel;
