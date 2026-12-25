import React from 'react';
import { useTranslation } from 'react-i18next';
import type { useUserManager } from '../../hooks/useUserManager';

/** Page n of m with previous and next. */
const UserPagination: React.FC<Pick<ReturnType<typeof useUserManager>, 'currentPage' | 'totalPages' | 'setCurrentPage'>> = ({ currentPage, totalPages, setCurrentPage }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-between">
      <div className="text-sm text-gray-700">
        {t('admin:ui.userManager.page', 'Page')} {currentPage} of {totalPages}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          disabled={currentPage === 1}
          className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          {t('admin:ui.userManager.previous', 'Previous')}
        </button>
        <button
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          disabled={currentPage === totalPages}
          className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          {t('admin:ui.userManager.next', 'Next')}
        </button>
      </div>
    </div>
  );
};

export default UserPagination;
