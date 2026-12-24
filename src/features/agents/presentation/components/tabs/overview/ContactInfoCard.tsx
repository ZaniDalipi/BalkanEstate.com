import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  agent: Agent;
}

/** The agent's phone, email, office address and website (only those they gave). */
const ContactInfoCard: React.FC<Props> = ({ agent }) => {
  const { t } = useTranslation(['agents']);
  if (!(agent.officePhone || agent.phone || agent.officeAddress || agent.websiteUrl || agent.email)) return null;
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <SoftIcon name="phone" className="w-8 h-8" />
            {t('profilePage.contactInfo', 'Contact Information')}
        </h3>
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            {(agent.officePhone || agent.phone) && (
                <a href={`tel:${agent.officePhone || agent.phone}`} className="flex items-center gap-3 text-gray-700 hover:text-blue-600 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
                        <SoftIcon name="phone" className="w-7 h-7" />
                    </div>
                    <div>
                        <div className="text-sm font-semibold">{agent.officePhone || agent.phone}</div>
                        <div className="text-xs text-gray-500">{t('profilePage.phone', 'Phone')}</div>
                    </div>
                </a>
            )}
            {agent.email && (
                <a href={`mailto:${agent.email}`} className="flex items-center gap-3 text-gray-700 hover:text-blue-600 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <SoftIcon name="envelope" className="w-7 h-7" />
                    </div>
                    <div>
                        <div className="text-sm font-semibold">{agent.email}</div>
                        <div className="text-xs text-gray-500">{t('profilePage.email', 'Email')}</div>
                    </div>
                </a>
            )}
            {agent.officeAddress && (
                <div className="flex items-center gap-3 text-gray-700">
                    <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center flex-shrink-0">
                        <SoftIcon name="pin" className="w-7 h-7" />
                    </div>
                    <div>
                        <div className="text-sm font-semibold">{agent.officeAddress}</div>
                        <div className="text-xs text-gray-500">{t('profilePage.officeAddress', 'Office Address')}</div>
                    </div>
                </div>
            )}
            {agent.websiteUrl && (
                <a href={agent.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-blue-600 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                        <SoftIcon name="globe" className="w-7 h-7" />
                    </div>
                    <div>
                        <div className="text-sm font-semibold">{agent.websiteUrl.replace(/^https?:\/\//, '')}</div>
                        <div className="text-xs text-gray-500">{t('profilePage.website', 'Website')}</div>
                    </div>
                </a>
            )}
        </div>
    </div>
  );
};

export default ContactInfoCard;
