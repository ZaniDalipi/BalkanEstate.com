import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import AgentLocationMap from './AgentLocationMap';

interface Props {
  agent: Agent;
  position: [number, number] | null;
  mapCardOpen: boolean;
  setMapCardOpen: (open: boolean) => void;
}

/** Where the agent works: the named areas, and their pin on a map when the position is valid. */
const ServiceAreaSection: React.FC<Props> = ({ agent, position, mapCardOpen, setMapCardOpen }) => {
  const { t } = useTranslation(['agents']);
  if (!position && !(agent.serviceAreas && agent.serviceAreas.length > 0)) return null;
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <SoftIcon name="pin" className="w-8 h-8" />
            {t('profilePage.serviceArea.title')}
        </h3>

        {/* Named service area tags */}
        {agent.serviceAreas && agent.serviceAreas.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
                {agent.serviceAreas.map((area: string) => (
                    <span
                        key={area}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-sm font-medium"
                    >
                        <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                        {area}
                    </span>
                ))}
            </div>
        )}
        {position && <AgentLocationMap agent={agent} position={position} mapCardOpen={mapCardOpen} setMapCardOpen={setMapCardOpen} />}
    </div>
  );
};

export default ServiceAreaSection;
