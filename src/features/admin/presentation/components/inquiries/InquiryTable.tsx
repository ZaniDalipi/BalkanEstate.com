import React from 'react';
import { useTranslation } from 'react-i18next';
import type { useInquiryManager } from '../../hooks/useInquiryManager';
import type { InquiryRowActions } from './inquiryRowActions';
import InquiryRow from './InquiryRow';

/** The inbox table with select-all, its rows and the empty note. */
const InquiryTable: React.FC<Pick<ReturnType<typeof useInquiryManager>, 'inquiries' | 'toggleSelectAll'> & { actions: InquiryRowActions }> = ({ inquiries, toggleSelectAll, actions }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left">
              <input
                type="checkbox"
                checked={actions.selectedIds.length === inquiries.length && inquiries.length > 0}
                onChange={toggleSelectAll}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded"
              />
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.sender')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.recipient')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.type')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.status')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.propertyLocation')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.date')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:inquiries.actions')}</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {inquiries.map((inquiry) => (
            <InquiryRow key={inquiry._id} inquiry={inquiry} {...actions} />
          ))}
        </tbody>
      </table>

      {inquiries.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          {t('admin:inquiries.noInquiriesFound')}
        </div>
      )}
    </div>
  );
};

export default InquiryTable;
