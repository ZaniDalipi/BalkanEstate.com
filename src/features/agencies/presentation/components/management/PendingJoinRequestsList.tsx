import React from 'react';
import { useTranslation } from 'react-i18next';
import { requestAgencyName, requestSentAt, type AgentJoinRequest } from '../../../domain/agencyManagement';

/** The agent's join requests still waiting for the agency's answer. */
const PendingJoinRequestsList: React.FC<{ requests: readonly AgentJoinRequest[] }> = ({ requests }) => {
  const { t } = useTranslation(['agencies', 'common']);
  if (requests.length === 0) return null;
  return (
    <div className="p-4 bg-yellow-50 border-2 border-yellow-200 rounded-lg">
      <h4 className="text-sm font-semibold text-yellow-900 mb-2">{t('agencies:management.pendingJoinRequests', 'Pending Join Requests')}</h4>
      <div className="space-y-2">
        {requests.map((request, i) => {
          const sentAt = requestSentAt(request);
          return (
            <div key={request._id || request.id || i} className="flex items-center justify-between p-3 bg-white rounded-lg border border-yellow-200">
              <div>
                <p className="font-medium text-gray-900">{requestAgencyName(request) || t('common:ui.agencyManagementSection.unknownAgency', 'Unknown Agency')}</p>
                <p className="text-xs text-gray-600">{t('agencies:management.sent', 'Sent:')} {sentAt ? new Date(sentAt).toLocaleDateString() : ''}</p>
              </div>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full">
                {t('agencies:management.pendingApproval', 'Pending Approval')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PendingJoinRequestsList;
