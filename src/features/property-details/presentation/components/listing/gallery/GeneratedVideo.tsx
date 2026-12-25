import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props { src?: string; isMuted: boolean; setIsMuted: (muted: boolean) => void; onEnd: () => void }

/** The generated showcase (mp4) with its badge, a sound toggle (kept by the gallery) and Skip. */
export const GeneratedVideo: React.FC<Props> = ({ src, isMuted, setIsMuted, onEnd }) => {
  const { t } = useTranslation(['property', 'rental']);
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        autoPlay
        muted={isMuted}
        playsInline
        loop={false}
        className="w-full h-full object-contain"
        onEnded={onEnd}
      />
      <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 bg-primary backdrop-blur-sm text-white font-semibold px-3 py-1.5 rounded-full text-xs">
        <SoftIcon name="video" className="w-5 h-5" />
        <span>{t('property:gallery.propertyShowcase', 'Property Showcase')}</span>
      </div>
      <button
        onClick={() => {
          setIsMuted(!isMuted);
          if (videoRef.current) {
            videoRef.current.muted = !isMuted;
          }
        }}
        className="absolute top-3 right-3 z-20 flex items-center justify-center w-10 h-10 bg-black/60 backdrop-blur-sm text-white rounded-full hover:bg-black/80 transition-colors"
        title={isMuted ? t('property:gallery.unmute') : t('property:gallery.mute')}
      >
        {isMuted ? (
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        ) : (
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        )}
      </button>
      <button
        onClick={onEnd}
        className="absolute bottom-16 right-3 z-20 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm text-neutral-800 font-medium px-3 py-1.5 rounded-full text-xs hover:bg-white transition-colors"
      >
        {t('property:gallery.skipVideo', 'Skip Video')}
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </>
  );
};
