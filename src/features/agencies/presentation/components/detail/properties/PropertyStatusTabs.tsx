import React from 'react';
import type { PropertiesByStatus } from '../../../../domain/agencyStats';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

export type PropertyStatusView = keyof PropertiesByStatus;

const TABS: { view: PropertyStatusView; key: string; fallback?: string; dot: string; badge: string }[] = [
  { view: 'active', key: 'agencyDetails:properties.activeListingsTitle', dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700' },
  { view: 'sold', key: 'agencyDetails:properties.soldPropertiesTitle', dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700' },
  { view: 'rented', key: 'agencyDetails:properties.rented', fallback: 'Rented', dot: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700' },
];

/** Active / sold / rented (rented only when there are any), with their counts. */
const PropertyStatusTabs: React.FC<{ byStatus: PropertiesByStatus; view: PropertyStatusView; onChange: (view: PropertyStatusView) => void }> = ({ byStatus, view, onChange }) => {
  const t = useAgencyT();
  return (
    <div className="flex bg-slate-100 rounded-xl p-1">
      {TABS.filter(tab => tab.view !== 'rented' || byStatus.rented.length > 0).map(tab => {
        const on = view === tab.view;
        return (
          <button
            key={tab.view}
            onClick={() => onChange(tab.view)}
            className={`relative flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300 ${on ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <span className={`w-2 h-2 rounded-full ${on ? tab.dot : 'bg-slate-300'}`}></span>
            {tab.fallback ? t(tab.key, tab.fallback) : t(tab.key)}
            <span className={`ml-1 px-2 py-0.5 text-xs font-bold rounded-md ${on ? tab.badge : 'bg-slate-200 text-slate-500'}`}>{byStatus[tab.view].length}</span>
          </button>
        );
      })}
    </div>
  );
};

export default PropertyStatusTabs;
