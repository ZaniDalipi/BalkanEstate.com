import React from 'react';
import { useTranslation } from 'react-i18next';
import type { useInquiryManager } from '../../hooks/useInquiryManager';

/** Page n of m with previous and next. */
const InquiryPagination: React.FC<Pick<ReturnType<typeof useInquiryManager>, 'currentPage' | 'totalPages' | 'setCurrentPage'>> = ({ currentPage, totalPages, setCurrentPage }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-between">
      <div className="text-sm text-gray-700">
        {t('admin:inquiries.pageOf', { current: currentPage, total: totalPages })}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          disabled={currentPage === 1}
          className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          {t('common:previous')}
        </button>
        <button
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          disabled={currentPage === totalPages}
          className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          {t('common:next')}
        </button>
      </div>
    </div>
  );
};

export default InquiryPagination;
