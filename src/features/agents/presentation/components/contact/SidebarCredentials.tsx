import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  agent: Agent;
}

/** The verified licence, certifications and awards (only what the agent has). */
const SidebarCredentials: React.FC<Props> = ({ agent }) => {
  const { t } = useTranslation(['agents']);
  const hasAny = (agent.licenseVerified && agent.licenseNumber) || (agent.certifications && agent.certifications.length > 0) || (agent.awards && agent.awards.length > 0);
  if (!hasAny) return null;
  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6 mt-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">{t('profilePage.credentials.title')}</h3>
        <div className="space-y-3">
            {agent.licenseVerified && agent.licenseNumber && (
            <div className="flex items-center gap-3">
                <SoftIcon name="shield" className="w-7 h-7 flex-shrink-0" />
                <div>
                    <p className="font-medium text-gray-900">{t('profilePage.credentials.licensedAgent')}</p>
                    <p className="text-sm text-gray-600 font-mono">{agent.licenseNumber}</p>
                </div>
            </div>
            )}
            {agent.certifications && agent.certifications.length > 0 && (
            <div className="flex items-center gap-3">
                <SoftIcon name="gradCap" className="w-7 h-7 flex-shrink-0" />
                <div>
                    <p className="font-medium text-gray-900">{t('profilePage.credentials.professionalCertifications')}</p>
                    <p className="text-sm text-gray-600">{agent.certifications.join(', ')}</p>
                </div>
            </div>
            )}
            {agent.awards && agent.awards.length > 0 && (
            <div className="flex items-center gap-3">
                <SoftIcon name="trophy" className="w-7 h-7 flex-shrink-0" />
                <div>
                    <p className="font-medium text-gray-900">{t('profilePage.credentials.awardsRecognition')}</p>
                    <p className="text-sm text-gray-600">{agent.awards.join(', ')}</p>
                </div>
            </div>
            )}
        </div>
    </div>
  );
};

export default SidebarCredentials;
