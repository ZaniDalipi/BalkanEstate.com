import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { truncateText } from '../../../domain/analyticsFormat';
import type { SidebarProperty } from './sidebarTypes';

/** The three most viewed listings this month. */
const TopPerformersCard: React.FC<{ topPerformers: SidebarProperty[]; onPropertyClick: (id: string) => void }> = ({ topPerformers, onPropertyClick }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-4">
      <h3 className="font-bold text-neutral-900 text-sm mb-3 flex items-center gap-2">
        <SoftIcon name="trophy" className="h-5 w-5" />
        {t('analytics:sidebar.topPerformers')}
      </h3>
      <div className="space-y-2">
        {topPerformers.slice(0, 3).map((prop, i) => (
          <div
            key={prop.id}
            onClick={() => onPropertyClick(prop.id)}
            className="flex items-center gap-2 p-2 rounded-lg hover:bg-neutral-50 cursor-pointer"
          >
            <SoftIcon name={(['medal1', 'medal2', 'medal3'] as const)[i]} className="h-5 w-5" />
            <span className="flex-1 text-sm text-neutral-700 truncate">
              {truncateText(prop.title, 20)}
            </span>
            <span className="text-sm font-bold text-primary">{prop.monthlyViews}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopPerformersCard;
