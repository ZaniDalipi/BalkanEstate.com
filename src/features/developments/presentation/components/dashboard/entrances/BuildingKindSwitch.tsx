import React from 'react';
import { useTranslation } from 'react-i18next';
import { BUILDING_KINDS, type BuildingKind, type DevelopmentBuilding } from '../../../../domain/types';

interface BuildingKindSwitchProps {
  building: DevelopmentBuilding;
  busy: boolean;
  onChange: (kind: BuildingKind) => void;
}

/** Zone (villas on one level) or apartment block (with floors): two pressed-state buttons. */
export const BuildingKindSwitch: React.FC<BuildingKindSwitchProps> = ({ building, busy, onChange }) => {
  const { t } = useTranslation('developments');
  const current: BuildingKind = building.kind ?? 'building';
  const label = (k: BuildingKind) => (k === 'zone' ? t('building.kindZone', 'Zone of villas or houses') : t('building.kindBlock', 'Apartment block'));

  return (
    <div role="group" aria-label={t('building.kindSwitchLabel', { name: building.name, defaultValue: 'Type of {{name}}' })} className="flex flex-wrap gap-1.5">
      {BUILDING_KINDS.map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={current === k}
          disabled={busy || current === k}
          onClick={() => onChange(k)}
          className={`inline-flex min-h-[44px] items-center rounded-lg border px-3 text-sm transition-colors disabled:cursor-default ${
            current === k ? 'border-primary bg-primary/10 font-semibold text-slate-900' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-60'
          }`}
        >
          {label(k)}
        </button>
      ))}
      {busy && <span role="status" className="self-center text-xs text-slate-600">{t('building.kindSaving', 'Saving…')}</span>}
    </div>
  );
};
