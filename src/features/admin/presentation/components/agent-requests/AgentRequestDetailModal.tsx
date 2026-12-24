import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgentRequest } from '../../../domain/agentRequest';

/** One request: the client, what they want, the agents, and the status, outcome and notes to change. */
const AgentRequestDetailModal: React.FC<{
  selectedRequest: AgentRequest;
  selectedOutcome: string;
  setSelectedOutcome: (value: string) => void;
  adminNotes: string;
  setAdminNotes: (value: string) => void;
  onClose: () => void;
  updateRequest: (requestId: string, updates: { status?: string; outcome?: string; notes?: string }) => void;
}> = ({ selectedRequest, selectedOutcome, setSelectedOutcome, adminNotes, setAdminNotes, onClose, updateRequest }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold">{t('agentConnections.requestDetails')}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Client Info */}
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900 mb-3">{t('agentConnections.clientInfo')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <SoftIcon name="envelope" className="w-5 h-5 flex-shrink-0" />
                <a href={`mailto:${selectedRequest.email}`} className="text-blue-600 hover:underline">
                  {selectedRequest.email}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <SoftIcon name="phone" className="w-5 h-5 flex-shrink-0" />
                <a href={`tel:${selectedRequest.phone}`} className="text-blue-600 hover:underline">
                  {selectedRequest.phone}
                </a>
              </div>
              <div className="flex items-center gap-2 md:col-span-2">
                <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
                <span>{selectedRequest.location}</span>
              </div>
            </div>
          </div>

          {/* Property Description */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">{t('agentConnections.propertyRequirements')}</h3>
            <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">{selectedRequest.propertyDescription}</p>
          </div>

          {/* Assigned Agents */}
          {selectedRequest.assignedAgents && selectedRequest.assignedAgents.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">{t('agentConnections.assignedAgents', { count: selectedRequest.assignedAgents.length })}</h3>
              <div className="flex flex-wrap gap-2">
                {selectedRequest.assignedAgents.map((agent) => (
                  <span key={agent._id} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                    {agent.userId?.name || agent.agentId || t('agentConnections.unknown')}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Status & Outcome */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('table.status')}</label>
              <select
                value={selectedRequest.status}
                onChange={(e) => updateRequest(selectedRequest._id, { status: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="pending">{t('filters.pending')}</option>
                <option value="assigned">{t('agentConnections.assigned')}</option>
                <option value="contacted">{t('agentConnections.contacted')}</option>
                <option value="completed">{t('agentConnections.completed')}</option>
                <option value="cancelled">{t('agentConnections.cancelled')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('agentConnections.outcome')}</label>
              <select
                value={selectedOutcome}
                onChange={(e) => setSelectedOutcome(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="pending">{t('agentConnections.outcomePending')}</option>
                <option value="success">{t('agentConnections.outcomeSuccess')}</option>
                <option value="no_response">{t('agentConnections.outcomeNoResponse')}</option>
                <option value="not_interested">{t('agentConnections.outcomeNotInterested')}</option>
              </select>
            </div>
          </div>

          {/* Admin Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('agentConnections.adminNotes')}</label>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder={t('agentConnections.addNotesPlaceholder')}
            />
          </div>

          {/* Metadata */}
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            <span>{t('agentConnections.created')} {new Date(selectedRequest.createdAt).toLocaleString()}</span>
            <span>{t('agentConnections.emailsSent')}: {selectedRequest.emailsSent}</span>
            {selectedRequest.completedAt && (
              <span>{t('agentConnections.completedAt')} {new Date(selectedRequest.completedAt).toLocaleString()}</span>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              {t('confirmations.cancel')}
            </button>
            <button
              onClick={() => updateRequest(selectedRequest._id, { outcome: selectedOutcome, notes: adminNotes })}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {t('form.save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentRequestDetailModal;
