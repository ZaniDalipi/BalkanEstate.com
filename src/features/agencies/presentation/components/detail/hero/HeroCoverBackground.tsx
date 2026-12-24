import React from 'react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { resolveGradientCss } from '../../../../domain/agencyGradient';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import type { ImageReposition } from '../../../hooks/detail/useImageReposition';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const PATTERN = 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="1"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")';

/** The banner behind the agency's identity: its cover image (draggable while repositioning) or gradient. */
const HeroCoverBackground: React.FC<{ agency: AgencyDetail; reposition: ImageReposition }> = ({ agency, reposition }) => {
  const t = useAgencyT();
  const moving = reposition.active.cover;
  const { x, y } = reposition.pos.cover;
  const place = [agency.city && ` in ${agency.city}`, agency.country && `, ${agency.country}`].filter(Boolean).join('');

  return (
    <div className="absolute inset-0 overflow-hidden">
      {agency.coverImage ? (
        <>
          <img
            src={optimizeImageUrl(agency.coverImage, { width: 1600 }) || agency.coverImage}
            alt={`${agency.name} - Real Estate Agency${place}`}
            className={`absolute inset-0 w-full h-full object-cover ${moving ? 'cursor-grab active:cursor-grabbing z-30 select-none' : ''}`}
            style={{ objectPosition: `${x}% ${y}%`, ...(moving ? { touchAction: 'none' } : {}) }}
            draggable={false}
            onMouseDown={moving ? e => reposition.startDrag(e, 'cover') : undefined}
            onTouchStart={moving ? e => reposition.startDrag(e, 'cover') : undefined}
          />
          {!moving && <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/90" />}
          {moving && (
            <>
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center z-40 pointer-events-none">
                <div className="bg-black/70 text-white px-6 py-3 rounded-xl text-sm font-medium backdrop-blur-sm pointer-events-none select-none">
                  {t('agencies:ui.agencyDetailPage.dragToRepositionCoverImage', 'Drag to reposition cover image')}
                </div>
              </div>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex gap-2">
                <button
                  onClick={() => reposition.finish('cover')}
                  className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl shadow-lg hover:bg-primary/90 transition-colors"
                >
                  {t('agencies:ui.agencyDetailPage.savePosition', 'Save Position')}
                </button>
                <button
                  onClick={() => reposition.cancel('cover')}
                  className="px-4 py-2 bg-white/90 text-slate-700 text-sm font-medium rounded-xl shadow-lg hover:bg-white transition-colors"
                >
                  {t('agencies:ui.agencyDetailPage.cancel', 'Cancel')}
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <div className="absolute inset-0" style={{ backgroundImage: resolveGradientCss(agency.coverGradient) }} />
      )}
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: PATTERN }} />
    </div>
  );
};

export default HeroCoverBackground;
