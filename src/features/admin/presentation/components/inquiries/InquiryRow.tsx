import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeIcon, TrashIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { Inquiry } from '../../../domain/adminInquiry';
import type { InquiryRowActions } from './inquiryRowActions';

/** One inquiry: sender, recipient, type, status, place, date and actions. */
const InquiryRow: React.FC<InquiryRowActions & { inquiry: Inquiry }> = ({ inquiry, selectedIds, setSelectedIds, handleViewInquiry, handleDeleteInquiry, formatDate, getStatusBadgeColor, getTypeBadgeColor }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <tr className={`hover:bg-gray-50 ${inquiry.status === 'new' ? 'bg-blue-50' : ''}`}>
      <td className="px-4 py-4">
        <input
          type="checkbox"
          checked={selectedIds.includes(inquiry._id)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedIds([...selectedIds, inquiry._id]);
            } else {
              setSelectedIds(selectedIds.filter(id => id !== inquiry._id));
            }
          }}
          className="w-4 h-4 text-blue-600 border-gray-300 rounded"
        />
      </td>
      <td className="px-4 py-4">
        <div>
          <div className="font-medium text-gray-900">{inquiry.buyerName}</div>
          <div className="text-sm text-gray-500">{inquiry.buyerEmail}</div>
          {inquiry.buyerPhone && (
            <div className="text-xs text-gray-400">{inquiry.buyerPhone}</div>
          )}
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center">
          <div className="w-8 h-8 rounded-full overflow-hidden mr-2 flex-shrink-0 bg-blue-50">
            <UserAvatar
              src={inquiry.recipientId?.avatarUrl}
              alt={inquiry.recipientName || ''}
              gender={inquiry.recipientId?.gender}
              seed={inquiry.recipientId?._id || inquiry.recipientName}
              avatarOptions={inquiry.recipientId?.avatarOptions}
              width={64}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="font-medium text-gray-900 text-sm">{inquiry.recipientName || '-'}</div>
            <div className="text-xs text-gray-500">{inquiry.recipientEmail || '-'}</div>
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-col items-start gap-1">
          {(inquiry as { priority?: string }).priority === 'high' && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold rounded-full bg-indigo-600 text-white whitespace-nowrap">
              <SoftIcon name="megaphone" className="w-4 h-4 flex-shrink-0" />
              {t('admin:inquiries.advertising', 'Advertising')}
            </span>
          )}
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTypeBadgeColor(inquiry.type)}`}>
            {(inquiry.type || '').replace('_', ' ')}
          </span>
        </div>
      </td>
      <td className="px-4 py-4">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(inquiry.status)}`}>
          {inquiry.status}
        </span>
      </td>
      <td className="px-4 py-4">
        {inquiry.propertyTitle ? (
          <div className="text-sm text-gray-900 max-w-[200px] truncate" title={inquiry.propertyTitle}>
            {inquiry.propertyTitle}
          </div>
        ) : inquiry.location ? (
          <div className="text-sm text-gray-600">{inquiry.location}</div>
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
        {formatDate(inquiry.createdAt)}
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
        <div className="flex gap-2">
          <button
            onClick={() => handleViewInquiry(inquiry)}
            className="text-blue-600 hover:text-blue-900"
            title={t('admin:ui.inquiryManager.viewDetails', 'View details')}
          >
            <EyeIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleDeleteInquiry(inquiry._id)}
            className="text-red-600 hover:text-red-900"
            title={t('admin:ui.inquiryManager.delete', 'Delete')}
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </td>
    </tr>
  );
};

export default InquiryRow;
