import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ArticleForm } from './useArticleForm';

/** The cover photo: click to upload, hover to change or take it away. */
const ArticleCoverPicker: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { coverImageUrl, coverImageFit, coverUploading, setCoverImageUrl, setCoverImagePublicId, handleCoverUpload } = f;
  const coverInputRef = useRef<HTMLInputElement>(null);
  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden mb-8 cursor-pointer group ${coverImageUrl ? 'aspect-[1200/628]' : 'h-40 border-2 border-dashed border-neutral-300 bg-neutral-50 hover:bg-neutral-100 hover:border-neutral-400'} transition-all`}
      onClick={() => coverInputRef.current?.click()}
    >
      {coverImageUrl ? (
        <>
          <img
            src={coverImageUrl}
            alt={t('admin:ui.articleManagerForm.cover', 'Cover')}
            className={`absolute inset-0 w-full h-full object-center ${coverImageFit === 'contain' ? 'object-contain bg-slate-100' : coverImageFit === 'fill' ? 'object-fill' : 'object-cover'}`}
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-white text-sm font-medium">{t('admin:ui.articleManagerForm.changeCoverPhoto', 'Change cover photo')}</span>
          </div>
          <button
            onClick={e => { e.stopPropagation(); setCoverImageUrl(''); setCoverImagePublicId(''); }}
            className="absolute top-3 right-3 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-slate-700 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ×
          </button>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center h-full gap-2 text-slate-400">
          {coverUploading ? (
            <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
          ) : (
            <>
              <SoftIcon name="photo" className="w-10 h-10" />
              <span className="text-sm font-medium">{t('admin:ui.articleManagerForm.addACoverPhoto', 'Add a cover photo')}</span>
              <span className="text-xs">{t('admin:ui.articleManagerForm.clickToUploadJpgPng', 'Click to upload · JPG, PNG, WebP · max 10MB')}</span>
            </>
          )}
        </div>
      )}
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => e.target.files?.[0] && handleCoverUpload(e.target.files[0])}
      />
    </div>
  );
};

export default ArticleCoverPicker;
