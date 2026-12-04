import React, { useState } from 'react';
import { PencilIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail, ImageKind } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import GradientPicker from './GradientPicker';
import MenuUploadOption from './MenuUploadOption';

interface CustomizeMenuProps {
  agency: AgencyDetail;
  uploading: Record<ImageKind, boolean>;
  onUploadCover: (file: File) => Promise<void>;
  onUploadLogo: (file: File) => Promise<void>;
  onReposition: (kind: ImageKind) => void;
  onSelectGradient: (presetId: string) => void;
}

const MoveIcon = () => (
  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
  </svg>
);

const ROW = 'w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors';

/** The admins' "Customize" menu on the banner: gradient, cover and logo images, repositioning. */
const CustomizeMenu: React.FC<CustomizeMenuProps> = ({ agency, uploading, onUploadCover, onUploadLogo, onReposition, onSelectGradient }) => {
  const t = useAgencyT();
  const [open, setOpen] = useState(false);
  const [showGradients, setShowGradients] = useState(false);
  const reposition = (kind: ImageKind) => {
    onReposition(kind);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => { setOpen(!open); if (showGradients) setShowGradients(false); }}
        className={`inline-flex items-center gap-1.5 px-3 py-2 backdrop-blur-md text-white text-sm font-medium rounded-xl border border-white/20 transition-all duration-300 ${
          open ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'
        }`}
      >
        <PencilIcon className="w-4 h-4" />
        <span className="hidden sm:inline">{t('banner.customize', 'Customize')}</span>
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-2 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden min-w-[200px]">
          <button onClick={() => setShowGradients(!showGradients)} className={ROW}>
            <SoftIcon name="sparkles" className="w-5 h-5 flex-shrink-0" />
            {t('banner.gradients')}
          </button>
          <MenuUploadOption inputId="cover-upload" icon="photo" label={t('banner.uploadImage')} uploading={uploading.cover} onFile={onUploadCover} />
          <MenuUploadOption
            inputId="logo-upload-menu" icon="camera" label={t('banner.changeLogo')} uploading={uploading.logo} onFile={onUploadLogo}
            className="border-t border-slate-100"
          />
          {agency.coverImage && (
            <button onClick={() => reposition('cover')} className={`${ROW} border-t border-slate-100`}>
              <MoveIcon />
              {t('agencies:ui.agencyDetailPage.repositionCover', 'Reposition Cover')}
            </button>
          )}
          {agency.logo && (
            <button onClick={() => reposition('logo')} className={`${ROW} border-t border-slate-100`}>
              <MoveIcon />
              {t('agencies:ui.agencyDetailPage.repositionLogo', 'Reposition Logo')}
            </button>
          )}
          {showGradients && (
            <GradientPicker
              selected={agency.coverGradient}
              onSelect={id => { setShowGradients(false); onSelectGradient(id); }}
              onClose={() => setShowGradients(false)}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default CustomizeMenu;
