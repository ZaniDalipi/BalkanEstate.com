import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { AvatarPhoto } from './useAvatarPhoto';

/** Upload a photo instead: the current or chosen photo, and a drop zone. */
const AvatarUploadTab: React.FC<{ photo: AvatarPhoto; currentAvatarUrl?: string }> = ({ photo, currentAvatarUrl }) => {
  const { t } = useTranslation(['account']);
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = photo.preview || currentAvatarUrl;

  return (
    <div className="space-y-6">
      {shown && (
        <div className="flex flex-col items-center gap-3">
          <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-neutral-200 shadow-lg">
            <img src={shown} alt={t('account:avatar.photoPreviewAlt')} className="w-full h-full object-cover" />
          </div>
          {photo.preview && <p className="text-sm text-green-600 font-medium">{t('account:avatar.readyToUpload')}</p>}
        </div>
      )}

      <div
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all backdrop-blur-sm ${
          photo.dragActive ? 'border-primary bg-primary/10' : 'border-white/60 bg-white/20 hover:border-primary/40 hover:bg-white/30'
        }`}
        {...photo.dropZone}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          aria-label={t('account:avatar.uploadPhoto')}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void photo.choose(file);
          }}
          className="hidden"
        />
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="w-7 h-7 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-700">{t('account:avatar.dragDropPhoto')}</p>
            <button type="button" onClick={() => inputRef.current?.click()} className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors">
              {t('account:avatar.browseFiles')}
            </button>
          </div>
          <p className="text-xs text-neutral-400">{t('account:avatar.imageRequirements')}</p>
        </div>
      </div>

      {photo.error && <p role="alert" className="text-sm text-red-500 text-center">{photo.error}</p>}
    </div>
  );
};

export default AvatarUploadTab;
