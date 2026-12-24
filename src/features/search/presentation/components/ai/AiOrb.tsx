import React from 'react';
import { MicrophoneIcon, StarIcon } from '@/src/shared/icons';
import type { OrbState } from '../../../domain/aiAssistant';

/** The assistant's face: glowing when idle, red while listening, bars while speaking, wobbling while thinking. */
const AiOrb: React.FC<{ state: OrbState; size?: 'sm' | 'md' | 'lg' }> = ({ state, size = 'md' }) => {
  const sz = { sm: 'w-9 h-9', md: 'w-14 h-14', lg: 'w-20 h-20' }[size];
  const ic = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-9 h-9' }[size];
  const ring = { sm: '-inset-1', md: '-inset-1.5', lg: '-inset-2' }[size];
  const anim = state === 'listening' ? 'anim-orb-listening' : state === 'speaking' ? 'anim-orb-speaking' : state === 'thinking' ? 'anim-orb-thinking' : 'anim-orb-glow';
  const grad = state === 'listening' ? 'bg-red-500' : 'bg-primary';

  return (
      <div className="relative flex-shrink-0">
          {(state === 'listening' || state === 'speaking') && (
              <div className={`absolute ${ring} rounded-full ${state === 'listening' ? 'bg-red-400/30' : 'bg-primary/20'} anim-ring-pulse`} />
          )}
          <div className={`${sz} rounded-full ${grad} anim-gradient-bg flex items-center justify-center ${anim} relative`}>
              {state === 'listening' ? <MicrophoneIcon className={`${ic} text-white`} />
                  : state === 'speaking' ? (
                      <div className="flex items-center gap-[2px]" style={{ height: size === 'lg' ? 20 : size === 'md' ? 14 : 10 }}>
                          {[...Array(4)].map((_, i) => <div key={i} className="w-[2.5px] bg-white/90 rounded-full anim-speak-bar" style={{ animationDelay: `${i * 0.1}s`, height: '100%' }} />)}
                      </div>
                  ) : <StarIcon className={`${ic} text-white`} />}
              <div className="absolute inset-0 rounded-full anim-shimmer pointer-events-none" />
          </div>
      </div>
  );
};

export default AiOrb;
