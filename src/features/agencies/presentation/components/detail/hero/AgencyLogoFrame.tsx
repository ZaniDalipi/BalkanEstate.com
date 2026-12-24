import React from 'react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import type { ImageReposition } from '../../../hooks/detail/useImageReposition';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { useFileDrop } from '../../../hooks/detail/useFileDrop';

interface AgencyLogoFrameProps {
  agency: AgencyDetail;
  reposition: ImageReposition;
  /** The owner may drop or pick a new logo. */
  canUpload: boolean;
  uploading: boolean;
  onUpload: (file: File) => Promise<void>;
}

const LOGO_BUTTON = 'px-3 py-1.5 text-xs font-medium rounded-lg shadow-lg transition-colors whitespace-nowrap';

/** The agency's logo: a drop target and an "Add logo" picker for the owner, draggable while repositioning. */
const AgencyLogoFrame: React.FC<AgencyLogoFrameProps> = ({ agency, reposition, canUpload, uploading, onUpload }) => {
  const t = useAgencyT();
  const drop = useFileDrop(onUpload, canUpload);
  const moving = reposition.active.logo;
  const { x, y } = reposition.pos.logo;

  return (
    <div
      ref={reposition.frames.logo}
      className={`relative w-28 h-28 md:w-32 md:h-32 rounded-2xl border-2 shadow-2xl overflow-hidden bg-white/10 backdrop-blur-md flex-shrink-0 ${
        drop.active ? 'border-primary border-dashed' : 'border-white/30'
      }`}
      {...drop.handlers}
    >
      {drop.active && (
        <div className="absolute inset-0 z-30 bg-primary/40 backdrop-blur-sm flex items-center justify-center pointer-events-none rounded-2xl">
          <SoftIcon name="photo" className="w-10 h-10" />
        </div>
      )}
      {uploading && (
        <div className="absolute inset-0 z-30 bg-black/30 backdrop-blur-[2px] flex items-center justify-center pointer-events-none rounded-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-white/30 border-t-white" />
        </div>
      )}
      {agency.logo ? (
        <>
          <img
            src={optimizeImageUrl(agency.logo, { width: 240 }) || agency.logo}
            alt={`${agency.name} logo - Real Estate Agency`}
            className={`w-full h-full object-cover ${moving ? 'cursor-grab active:cursor-grabbing z-20 select-none' : ''}`}
            style={{ objectPosition: `${x}% ${y}%`, ...(moving ? { touchAction: 'none' } : {}) }}
            draggable={false}
            onMouseDown={moving ? e => reposition.startDrag(e, 'logo') : undefined}
            onTouchStart={moving ? e => reposition.startDrag(e, 'logo') : undefined}
          />
          {moving && (
            <>
              <div className="absolute inset-0 border-2 border-dashed border-white/60 rounded-2xl pointer-events-none z-10" />
              <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 z-50 flex gap-1.5">
                <button onClick={() => reposition.finish('logo')} className={`${LOGO_BUTTON} bg-primary text-white hover:bg-primary/90`}>
                  {t('agencies:ui.agencyDetailPage.save', 'Save')}
                </button>
                <button onClick={() => reposition.cancel('logo')} className={`${LOGO_BUTTON} bg-white/90 text-slate-700 hover:bg-white`}>
                  {t('agencies:ui.agencyDetailPage.cancel', 'Cancel')}
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          {canUpload ? (
            <label htmlFor="logo-upload-drop" className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-colors">
              <svg className="w-8 h-8 text-white/70 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-[10px] text-white/60 font-medium">{t('banner.addLogo', 'Add Logo')}</span>
              <input
                id="logo-upload-drop" type="file" accept="image/*" className="hidden"
                onChange={e => { const file = e.target.files?.[0]; if (file) void onUpload(file); }}
              />
            </label>
          ) : (
            <SoftIcon name="building" className="w-16 h-16" />
          )}
        </div>
      )}
    </div>
  );
};

export default AgencyLogoFrame;
