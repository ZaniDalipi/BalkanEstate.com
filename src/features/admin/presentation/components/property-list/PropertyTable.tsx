import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { usePropertyManager } from '../../hooks/usePropertyManager';
import type { PropertyRowActions } from './propertyRowActions';
import PropertyTableRow from './PropertyTableRow';
import PropertyPagination from './PropertyPagination';

/** The admin property table, its empty state and its pages. */
const PropertyTable: React.FC<Pick<ReturnType<typeof usePropertyManager>, 'properties' | 'isLoading' | 'currentPage' | 'totalPages' | 'totalProperties' | 'setCurrentPage'> & { actions: PropertyRowActions }> = ({ properties, isLoading, actions, currentPage, totalPages, totalProperties, setCurrentPage }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.property', 'Property')}</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.location', 'Location')}</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.price', 'Price')}</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.specs', 'Specs')}</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.owner', 'Owner')}</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.status', 'Status')}</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.date', 'Date')}</th>
              <th className="px-4 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">{t('admin:ui.propertyManager.actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {properties.map((property) => (
              <PropertyTableRow key={property._id} property={property} {...actions} />
            ))}
          </tbody>
        </table>

        {properties.length === 0 && !isLoading && (
          <div className="text-center py-16">
            <SoftIcon name="home" className="w-12 h-12 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">{t('admin:ui.propertyManager.noPropertiesFound', 'No properties found')}</p>
            <p className="text-gray-400 text-sm mt-1">{t('admin:ui.propertyManager.tryAdjustingYourFilters', 'Try adjusting your filters')}</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <PropertyPagination currentPage={currentPage} totalPages={totalPages} totalProperties={totalProperties} setCurrentPage={setCurrentPage} />
      )}
    </div>
  );
};

export default PropertyTable;
