import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { CredentialsSection, type Credential } from '@/src/features/credentials';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  agent: Agent;
  credentials: Credential[];
}

/** The verified licence (when there is one) and the agent's public credentials. */
const CredentialsBlock: React.FC<Props> = ({ agent, credentials }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <SoftIcon name="shield" className="w-8 h-8" />
            {t('profilePage.credentials.title')}
        </h3>

        <div className="space-y-4">
            {/* Licensed Real Estate Agent — only show when license is verified */}
            {agent.licenseVerified && agent.licenseNumber && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-5">
                <div className="flex items-start gap-4">
                    <SoftIcon name="shield" className="w-12 h-12 flex-shrink-0" />
                    <div className="flex-1">
                        <h4 className="font-bold text-gray-900 text-lg mb-1">{t('profilePage.credentials.licensedAgent')}</h4>
                        <p className="text-blue-700 font-mono text-sm font-semibold">
                            {agent.licenseNumber}
                        </p>
                        {(agent.city || agent.country) && (
                        <p className="text-gray-600 text-sm mt-1">
                            {t('profilePage.credentials.authorizedToPractice', { city: agent.city || '', country: agent.country || '' })}
                        </p>
                        )}
                    </div>
                </div>
            </div>
            )}

            {/* Professional Credentials from API */}
            {credentials.length > 0 && (
                <CredentialsSection
                    credentials={credentials}
                    isOwner={false}
                    onCredentialsChange={() => {}}
                    className="mt-4"
                />
            )}
        </div>
    </div>
  );
};

export default CredentialsBlock;
