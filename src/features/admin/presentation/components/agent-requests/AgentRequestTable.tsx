import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { agentRequestStatusColor, agentRequestOutcomeColor } from '../../../domain/agentRequestDisplay';
import type { AgentRequest } from '../../../domain/agentRequest';

/** The requests, a page at a time. */
const AgentRequestTable: React.FC<{
  isLoading: boolean;
  filteredRequests: AgentRequest[];
  openDetailModal: (request: AgentRequest) => void;
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
}> = ({ isLoading, filteredRequests, openDetailModal, currentPage, setCurrentPage, totalPages }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('agentConnections.client')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('table.location')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('table.status')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('agentConnections.outcome')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('agentConnections.agents')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('agentConnections.emailsSent')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('table.date')}</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center">
                  <div className="flex justify-center">
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                </td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                  {t('agentConnections.noRequests')}
                </td>
              </tr>
            ) : (
              filteredRequests.map((request) => (
                <tr key={request._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="font-medium text-gray-900">{request.email}</span>
                      <span className="text-sm text-gray-500">{request.phone}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
                      <span className="text-gray-700">{request.location}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${agentRequestStatusColor(request.status)}`}>
                      {request.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${agentRequestOutcomeColor(request.outcome || 'pending')}`}>
                      {(request.outcome || 'pending').replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-gray-700">{request.assignedAgents?.length || 0}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-gray-700">{request.emailsSent || 0}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {new Date(request.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openDetailModal(request)}
                      className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 hover:text-blue-600"
                      title={t('admin:ui.agentRequestManager.viewDetails', 'View Details')}
                    >
                      <EyeIcon className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            {t('table.previous')}
          </button>
          <span className="text-sm text-gray-500">
            {t('agentConnections.pageOf', { current: currentPage, total: totalPages })}
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            {t('table.next')}
          </button>
        </div>
      )}
    </div>
  );
};

export default AgentRequestTable;
