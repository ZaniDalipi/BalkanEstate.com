import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import type { usePropertyManager } from '../../hooks/usePropertyManager';

/** Page n of m with previous and next. */
const PropertyPagination: React.FC<Pick<ReturnType<typeof usePropertyManager>, 'currentPage' | 'totalPages' | 'totalProperties' | 'setCurrentPage'>> = ({ currentPage, totalPages, totalProperties, setCurrentPage }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-between">
      <div className="text-sm text-gray-600">
        {t('admin:ui.propertyManager.page', 'Page')} <span className="font-medium">{currentPage}</span> {t('admin:ui.propertyManager.of', 'of')} <span className="font-medium">{totalPages}</span>
        <span className="text-gray-400 ml-2">({totalProperties} {t('admin:ui.propertyManager.totalProperties2', 'total properties)')}</span>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          disabled={currentPage === 1}
          className="flex items-center gap-1 px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          {t('admin:ui.propertyManager.previous', 'Previous')}
        </button>
        <button
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          disabled={currentPage === totalPages}
          className="flex items-center gap-1 px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
        >
          {t('admin:ui.propertyManager.next', 'Next')}
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PropertyPagination;
