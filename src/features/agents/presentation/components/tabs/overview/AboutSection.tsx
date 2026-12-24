import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';

interface Props {
  agent: Agent;
  firstName: string;
  yearsExperience: number;
  isAgencyAgent: string | false | undefined;
}

/** The agent's bio, or a short introduction made from their figures. */
const AboutSection: React.FC<Props> = ({ agent, firstName, yearsExperience, isAgencyAgent }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div>
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-3 sm:mb-4 lg:mb-6 pb-2 sm:pb-3 border-b border-gray-200">
            {t('profilePage.about.title', { name: firstName })}
        </h2>
        <div className="prose prose-sm sm:prose-base lg:prose-lg text-gray-700 leading-relaxed">
            {agent.bio || (
                <p className="text-sm sm:text-base lg:text-lg">
                    {firstName} {t('agents:ui.agentProfileTabs.isADedicatedRealEstate', 'is a dedicated real estate professional with')} {yearsExperience} {t('agents:ui.agentProfileTabs.yearsOfExperienceInThe', 'years of experience in the industry')}{isAgencyAgent && ` as part of the ${agent.agencyName} team`}.
                    {firstName} {t('agents:ui.agentProfileTabs.specializesInHelpingClientsAchieve', 'specializes in helping clients achieve their real estate goals through expert market knowledge and personalized service.')}
                </p>
            )}
        </div>
    </div>
  );
};

export default AboutSection;
