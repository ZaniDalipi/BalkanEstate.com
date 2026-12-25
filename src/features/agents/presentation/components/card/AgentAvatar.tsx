import React, { useState } from 'react';
import type { Agent } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';
import { useAppContext } from '@/src/app/providers/AppContext';
import { agentPhotoAlt } from '../../../domain/agentCard';

/** The agent's photo (the signed-in agent sees their newest), fading in; the default avatar without one. */
export const AgentAvatar: React.FC<{ agent: Agent }> = ({ agent }) => {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { state } = useAppContext();

  // Use AppContext avatar if this agent is the current user (immediate propagation)
  const isCurrentUser = state.currentUser && (
    agent.userId === state.currentUser.id
  );
  const avatarUrl = isCurrentUser && state.currentUser?.avatarUrl
    ? state.currentUser.avatarUrl
    : agent.avatarUrl;

  if (!agent.avatarUrl || error) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <DefaultAvatar gender={agent.gender} seed={agent.userId || agent.agentId || agent.name} avatarOptions={agent.avatarOptions} show3d />
      </div>
    );
  }

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 bg-blue-50 " />
      )}
      <img
        src={optimizeImageUrl(avatarUrl, { width: 192, quality: 'auto', crop: 'fill' })}
        alt={agentPhotoAlt(agent)}
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ aspectRatio: '1/1' }}
        width={192}
        height={192}
        onError={() => setError(true)}
        onLoad={() => setLoaded(true)}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </>
  );
};
