import React from 'react';
import { useTranslation } from 'react-i18next';
import { localizePath } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import PropertyRow, { type PropertyRowData } from '../cards/PropertyRow';
import { EmptyState, LoadingSkeleton } from './PropertiesStates';

interface PropertiesSectionProps {
  propertiesStats?: PropertyRowData[];
  isLoading: boolean;
  maxViews: number;
  onPropertyClick: (id: string) => void;
  onAddProperty: () => void;
}

const PropertiesSection: React.FC<PropertiesSectionProps> = ({
  propertiesStats,
  isLoading,
  maxViews,
  onPropertyClick,
  onAddProperty,
}) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="lg:col-span-2">
      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
          <h2 className="font-bold text-neutral-900 text-sm">{t('analytics:properties.title')}</h2>
          <span className="text-xs text-neutral-400">{t('analytics:stats.listings', { count: propertiesStats?.length || 0 })}</span>
        </div>
        <div className="divide-y divide-neutral-100 max-h-[640px] overflow-y-auto">
          {isLoading ? (
            <LoadingSkeleton />
          ) : propertiesStats && propertiesStats.length > 0 ? (
            propertiesStats.map((property, index) => (
              <PropertyRow
                key={property.propertyId}
                property={property}
                rank={index + 1}
                maxViews={maxViews}
                href={localizePath(paths.property(property.propertyId))}
                onClick={() => onPropertyClick(property.propertyId)}
              />
            ))
          ) : (
            <EmptyState onAddProperty={onAddProperty} />
          )}
        </div>
      </div>
    </div>
  );
};

export default PropertiesSection;
