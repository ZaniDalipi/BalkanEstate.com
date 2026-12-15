import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatDuration } from '../../../../domain/analyticsFormat';
import type { PropertyRowData } from '../../../../domain/propertyRow';

type Engagement = Pick<PropertyRowData, 'periodUniqueViews' | 'avgDuration' | 'saves' | 'inquiries'>;

/** Unique views, time on page, saves and inquiries, as small chips (wider screens). */
const RowEngagement: React.FC<{ property: Engagement }> = ({ property }) => {
  const { t } = useTranslation(['analytics']);
  const engagement: Array<{ icon: React.ReactNode; label: string }> = [];
  if (property.periodUniqueViews !== undefined) {
    engagement.push({
      icon: <SoftIcon name="users" className="h-4 w-4" />,
      label: t('analytics:properties.uniqueViews', { count: property.periodUniqueViews }),
    });
  }
  if (property.avgDuration) {
    engagement.push({
      icon: <SoftIcon name="clock" className="h-4 w-4" />,
      label: t('analytics:properties.avgTime', { time: formatDuration(property.avgDuration) }),
    });
  }
  if (property.saves !== undefined) {
    engagement.push({
      icon: <SoftIcon name="heart" className="h-4 w-4" />,
      label: t('analytics:properties.saves', { count: property.saves }),
    });
  }
  if (property.inquiries !== undefined) {
    engagement.push({
      icon: <SoftIcon name="chat" className="h-4 w-4" />,
      label: t('analytics:properties.inquiries', { count: property.inquiries }),
    });
  }

  if (engagement.length === 0) return null;
  return (
    <div className="mt-1.5 hidden sm:flex items-center gap-1.5 flex-wrap">
      {engagement.map((item, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-neutral-100 text-[11px] text-neutral-600"
        >
          {item.icon}
          {item.label}
        </span>
      ))}
    </div>
  );
};

export default RowEngagement;
