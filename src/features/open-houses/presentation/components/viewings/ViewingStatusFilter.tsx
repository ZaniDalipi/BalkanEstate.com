import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ViewingCounts, ViewingStatusFilter as Filter } from '../../../domain/viewingRequest';

interface Props {
  value: Filter;
  counts: ViewingCounts;
  onChange: (next: Filter) => void;
}

/** The status tabs above the list, each with its count. */
const ViewingStatusFilter: React.FC<Props> = ({ value, counts, onChange }) => {
  const { t } = useTranslation(['common', 'property']);
  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: t('common:all', 'All'), count: counts.total },
    { key: 'pending', label: t('property:viewings.status.pending', 'Pending'), count: counts.pending },
    { key: 'confirmed', label: t('property:viewings.status.approved', 'Approved'), count: counts.confirmed },
    { key: 'cancelled', label: t('property:viewings.status.declined', 'Declined'), count: counts.cancelled },
    { key: 'completed', label: t('property:viewings.status.completed', 'Completed'), count: counts.completed },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map(tab => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border backdrop-blur-sm ${
            value === tab.key
              ? 'bg-white/70 text-primary border-white/60 shadow-sm'
              : 'text-neutral-600 hover:bg-white/40 border-transparent hover:border-white/30'
          }`}
        >
          {tab.label}
          {tab.count > 0 && (
            <span className={`ml-1.5 px-1.5 py-0.5 text-xs rounded-full ${
              value === tab.key ? 'bg-primary/15 text-primary' : 'bg-neutral-200/60 text-neutral-500'
            }`}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};

export default ViewingStatusFilter;
