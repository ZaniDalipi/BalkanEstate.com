import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export interface HeroSearchTab<T extends string> {
  id: T;
  label: string;
  icon: SoftIconName;
}

interface HeroSearchTabsProps<T extends string> {
  tabs: HeroSearchTab<T>[];
  active: T;
  onChange: (tab: T) => void;
  label: string;
}

/** What the hero's search looks in: two by two on phones, so nothing is cut off; one row from `sm` up. */
const HeroSearchTabs = <T extends string>({ tabs, active, onChange, label }: HeroSearchTabsProps<T>) => (
  <div role="group" aria-label={label} className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        aria-pressed={active === tab.id}
        onClick={() => onChange(tab.id)}
        className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium leading-tight transition-colors sm:rounded-xl sm:px-4 sm:text-sm landscape:min-h-8 ${
          active === tab.id ? 'bg-white text-primary shadow-lg' : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-white'
        }`}
      >
        <SoftIcon name={tab.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
        <span className="min-w-0 break-words">{tab.label}</span>
      </button>
    ))}
  </div>
);

export default HeroSearchTabs;
