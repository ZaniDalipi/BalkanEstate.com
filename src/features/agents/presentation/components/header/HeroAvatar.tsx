import React, { useState } from 'react';
import type { Agent } from '@/src/shared/types/models';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';
import { SoftIcon } from '@/src/shared/illustrations';

/** The agent's photo with the verified badge; the drawn avatar when there is no photo or it fails to load. */
const HeroAvatar: React.FC<{ agent: Agent; avatarUrl?: string }> = ({ agent, avatarUrl }) => {
  // A failed photo shows the drawn avatar; a new URL (another agent) tries again.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const resolvedAvatarUrl = avatarUrl;
  const imgError = !!resolvedAvatarUrl && failedUrl === resolvedAvatarUrl;
  return (
    <div className="relative flex-shrink-0">
        <div className="w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44 rounded-xl sm:rounded-2xl overflow-hidden shadow-lg sm:shadow-md border-2 sm:border-4 border-white/50" style={{ boxShadow: '0 10px 25px rgba(0,0,0,0.12), inset 2px 2px 2px 0 rgba(255,255,255,0.5), inset -1px -1px 1px 1px rgba(255,255,255,0.3)' }}>
            {resolvedAvatarUrl && !imgError ? (
                <img
                    key={resolvedAvatarUrl}
                    src={resolvedAvatarUrl}
                    alt={agent.name}
                    className="w-full h-full object-cover object-center"
                    onError={() => setFailedUrl(resolvedAvatarUrl ?? null)}
                />
            ) : (
                <DefaultAvatar gender={agent.gender} seed={agent.userId || agent.agentId || agent.name} avatarOptions={agent.avatarOptions} show3d />
            )}
        </div>
        {/* Verified Badge */}
        <div className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 bg-white p-0.5 sm:p-1 rounded-full shadow-lg border-2 border-white">
            <SoftIcon name="shield" className="w-7 h-7 sm:w-8 sm:h-8" />
        </div>
    </div>
  );
};

export default HeroAvatar;
