import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRightIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/utils/currency';
import ProgressBar from '../charts/ProgressBar';
import Sparkline from '../charts/Sparkline';
import { getPerformanceColor, calculateTrend } from '../../../domain/analyticsFormat';
import type { PropertyRowData } from '../../../domain/propertyRow';
import RowEngagement from './row/RowEngagement';
import RowPhoto from './row/RowPhoto';
import RowViews from './row/RowViews';

export type { PropertyRowData };

export interface PropertyRowProps {
  property: PropertyRowData;
  rank: number;
  maxViews: number;
  /** Localized URL of the property page, so the row is a real link. */
  href?: string;
  onClick?: () => void;
}

/**
 * Property row component
 * A clickable listing summary: photo, location and price, the period's views
 * with a daily sparkline and trend, and engagement stats.
 */
const PropertyRow: React.FC<PropertyRowProps> = ({ property, rank, maxViews, href, onClick }) => {
  const { t } = useTranslation(['analytics']);

  const performanceLevel = maxViews > 0 ? property.periodViews / maxViews : 0;
  const { text: performanceColor, bar: barColor } = getPerformanceColor(performanceLevel);
  const trend =
    property.previousPeriodViews !== undefined
      ? calculateTrend(property.periodViews, property.previousPeriodViews)
      : null;
  const location = [property.city, property.country].filter(Boolean).join(', ');

  // A plain left click navigates in-app; modified clicks (new tab) keep the link's default.
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onClick) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onClick();
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      aria-label={t('analytics:properties.openProperty', { title: property.title })}
      className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 hover:bg-neutral-50 focus-visible:bg-neutral-50 focus-visible:outline-none transition-colors group cursor-pointer"
    >
      <RowPhoto imageUrl={property.imageUrl} rank={rank} status={property.status} />

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <h4 className="font-semibold text-neutral-900 text-sm truncate group-hover:text-primary transition-colors">
            {property.title}
          </h4>
          {property.isPromoted && (
            <span className="flex-shrink-0 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-purple-100 text-purple-700 flex items-center gap-0.5">
              <SoftIcon name="sparkles" className="h-3.5 w-3.5" />
              PRO
            </span>
          )}
        </div>

        <div className="mt-0.5 flex items-center gap-x-3 gap-y-0.5 flex-wrap text-xs text-neutral-500">
          {property.price ? (
            <span className="font-semibold text-neutral-800">
              {formatPrice(property.price, property.country || 'Serbia')}
            </span>
          ) : null}
          {location && (
            <span className="flex items-center gap-1 min-w-0">
              <SoftIcon name="pin" className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{location}</span>
            </span>
          )}
          {property.beds ? (
            <span className="hidden sm:flex items-center gap-1">
              <SoftIcon name="bed" className="h-4 w-4" />
              {property.beds}
            </span>
          ) : null}
          {property.sqft ? <span className="hidden sm:inline">{property.sqft} m²</span> : null}
        </div>

        <RowEngagement property={property} />

        <div className="mt-2 max-w-[220px]">
          <ProgressBar value={property.periodViews} max={maxViews} color={barColor} />
        </div>
      </div>

      {/* Views trend */}
      {property.dailyViews && property.dailyViews.length > 1 && (
        <Sparkline
          data={property.dailyViews}
          width={96}
          height={36}
          className={`hidden md:block flex-shrink-0 ${performanceLevel > 0.3 ? performanceColor : 'text-primary'}`}
        />
      )}

      <RowViews periodViews={property.periodViews} totalViews={property.totalViews} trend={trend} performanceColor={performanceColor} />

      <ChevronRightIcon className="hidden sm:block h-4 w-4 flex-shrink-0 text-neutral-300 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
    </a>
  );
};

export default PropertyRow;
