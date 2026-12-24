import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { BALKAN_LOCATIONS } from '@/src/shared/geo/balkanLocations';
import { PLAIN_INPUT } from '../profileStyles';

interface Props {
  areas: string[];
  onAdd: (area: string) => void;
  onRemove: (area: string) => void;
}

/** The places an agent serves: chips to remove, and a list to add from. */
const ServiceAreasField: React.FC<Props> = ({ areas, onAdd, onRemove }) => {
  const { t } = useTranslation(['account', 'common']);
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label htmlFor="addServiceArea" className="block text-sm font-medium text-neutral-700">{t('agent.serviceAreas')}</label>
        {areas.length > 0 && (
          <span className="text-xs bg-primary/80 text-white px-2.5 py-1 rounded-xl backdrop-blur-sm border border-primary/30">
            {areas.length} {areas.length !== 1 ? t('agent.areas') : t('agent.area')}
          </span>
        )}
      </div>
      {areas.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {areas.map((area) => (
            <div key={area} className="flex items-center gap-2 bg-primary/10 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-primary/20">
              <span className="text-sm font-medium text-neutral-700">{area}</span>
              <button type="button" onClick={() => onRemove(area)} aria-label={`${t('common:remove', 'Remove')} ${area}`} className="text-neutral-500 hover:text-red-500 transition-colors">
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <select
        id="addServiceArea"
        defaultValue=""
        onChange={(e) => {
          if (!e.target.value) return;
          onAdd(e.target.value);
          e.target.value = '';
        }}
        className={PLAIN_INPUT}
      >
        <option value="">{t('agent.addServiceArea')}</option>
        {BALKAN_LOCATIONS.map((location) => (
          <option key={location.code} value={location.name} disabled={areas.includes(location.name)}>{location.name}</option>
        ))}
      </select>
      <p className="text-xs text-neutral-500 mt-1">{t('agent.serviceAreasHint')}</p>
    </div>
  );
};

export default ServiceAreasField;
