import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Agent } from '@/types';
import { optimizeImageUrl } from '@/config/mediaConfig';
import DefaultAvatar from '@/components/shared/DefaultAvatar';
import { EnvelopeIcon, PhoneIcon } from '@/constants';
import MapInvalidator from '../MapInvalidator';
import { colouredPin, GOOGLE_TILES } from '../mapMarkers';

interface Props {
  agent: Agent;
  position: [number, number];
  mapCardOpen: boolean;
  setMapCardOpen: (open: boolean) => void;
}

/** The agent's pin; clicking it opens a card with their details and call/email buttons. */
const AgentLocationMap: React.FC<Props> = ({ agent, position, mapCardOpen, setMapCardOpen }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="rounded-xl overflow-hidden shadow-lg border border-gray-200 relative">
        <MapContainer
            center={position}
            zoom={13}
            scrollWheelZoom={true}
            className="w-full h-80"
            maxZoom={23}
            minZoom={3}
        >
            <TileLayer {...GOOGLE_TILES} />
            <MapInvalidator />
            <Marker position={position} icon={colouredPin('blue')} eventHandlers={{ click: () => setMapCardOpen(!mapCardOpen) }}>
                <Popup>
                    <div className="text-center min-w-[200px]">
                        <div className="w-16 h-16 rounded-full mx-auto mb-3 overflow-hidden border-2 border-gray-300 flex-shrink-0">
                            {agent.avatarUrl ? (
                                <img src={optimizeImageUrl(agent.avatarUrl, { width: 128 }) || agent.avatarUrl} alt={agent.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
                            ) : (
                                <DefaultAvatar gender={agent.gender} seed={agent.userId || agent.agentId || agent.name} avatarOptions={agent.avatarOptions} show3d />
                            )}
                        </div>
                        <p className="font-bold text-base mb-1">{agent.name}</p>
                        <p className="text-sm text-gray-600 mb-3">{agent.city}, {agent.country}</p>
                        {agent.phone && (
                            <a
                                href={`tel:${agent.phone}`}
                                className="flex items-center justify-center gap-2 w-full bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg font-semibold mb-2 transition-colors text-sm"
                            >
                                <PhoneIcon className="w-4 h-4" />
                                {t('agents:ui.agentProfileTabs.call', 'Call')}
                            </a>
                        )}
                        {agent.email && (
                            <a
                                href={`mailto:${agent.email}`}
                                className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg font-semibold transition-colors text-sm"
                            >
                                <EnvelopeIcon className="w-4 h-4" />
                                Email
                            </a>
                        )}
                    </div>
                </Popup>
            </Marker>
        </MapContainer>

        {/* Card with Agent Info - shows on click */}
        <div className={`absolute inset-0 bg-gradient-to-t from-indigo-950/85 via-indigo-900/40 to-transparent transition-opacity duration-300 flex items-end p-6 ${mapCardOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setMapCardOpen(false)}>
            <div className="w-full text-white text-center pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                <div className="w-20 h-20 rounded-full mx-auto mb-3 overflow-hidden border-4 border-indigo-300 flex-shrink-0">
                    {agent.avatarUrl ? (
                        <img src={optimizeImageUrl(agent.avatarUrl, { width: 128 }) || agent.avatarUrl} alt={agent.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
                    ) : (
                        <DefaultAvatar gender={agent.gender} seed={agent.userId || agent.agentId || agent.name} avatarOptions={agent.avatarOptions} show3d />
                    )}
                </div>
                <p className="font-bold text-lg">{agent.name}</p>
                <p className="text-sm text-indigo-200 mb-3">{agent.city}, {agent.country}</p>
                {agent.email && (
                    <p className="text-xs text-indigo-300 mb-4 truncate">{agent.email}</p>
                )}
                <div className="flex gap-2">
                    {agent.phone && (
                        <a
                            href={`tel:${agent.phone}`}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-lg font-semibold transition-colors text-sm pointer-events-auto"
                        >
                            {t('agents:ui.agentProfileTabs.call', 'Call')}
                        </a>
                    )}
                    <a
                        href={`mailto:${agent.email}`}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg font-semibold transition-colors text-sm pointer-events-auto"
                    >
                        Email
                    </a>
                </div>
            </div>
        </div>
    </div>
  );
};

export default AgentLocationMap;
