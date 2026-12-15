import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { truncateText } from '../../../domain/analyticsFormat';
import type { SidebarProperty } from './sidebarTypes';

/** The two listings with the fewest views. */
const NeedsAttentionCard: React.FC<{ needsAttention: SidebarProperty[]; onPropertyClick: (id: string) => void }> = ({ needsAttention, onPropertyClick }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="bg-orange-50 rounded-xl border border-orange-200 p-4">
      <h3 className="font-bold text-neutral-900 text-sm mb-3 flex items-center gap-2">
        <SoftIcon name="warning" className="h-5 w-5" />
        {t('analytics:sidebar.needsAttention')}
      </h3>
      <div className="space-y-2">
        {needsAttention.slice(0, 2).map((prop) => (
          <div
            key={prop.id}
            onClick={() => onPropertyClick(prop.id)}
            className="flex items-center justify-between p-2 bg-white rounded-lg cursor-pointer hover:shadow-sm transition-shadow"
          >
            <span className="text-xs text-neutral-700 truncate flex-1">
              {truncateText(prop.title, 18)}
            </span>
            <span className="text-xs text-orange-600 font-medium ml-2">
              {t('analytics:properties.views', { count: prop.monthlyViews })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NeedsAttentionCard;
