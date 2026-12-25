import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleForm } from './useArticleForm';

/** The cover by URL, how it fills its frame, and the search-result preview. */
const ArticleCoverSettings: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { coverImageUrl, setCoverImageUrl, fieldErrors, setFieldErrors, coverImageFit, setCoverImageFit, title, excerpt } = f;
  return (
    <>
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.coverImageUrl', 'Cover Image URL')}</h3>
        <input
          type="url"
          value={coverImageUrl}
          onChange={e => { setCoverImageUrl(e.target.value); if (fieldErrors.coverImageUrl) setFieldErrors(p => ({ ...p, coverImageUrl: undefined })); }}
          placeholder="https://…"
          className={`w-full text-sm border rounded-lg px-3 py-2 bg-white text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${fieldErrors.coverImageUrl ? 'border-red-400 focus:ring-red-300' : 'border-neutral-200 focus:ring-slate-900/20'}`}
        />
        {fieldErrors.coverImageUrl
          ? <p className="text-[11px] text-red-500 mt-1">{fieldErrors.coverImageUrl}</p>
          : <p className="text-[11px] text-slate-400 mt-1">{t('admin:ui.articleManagerForm.orPasteUrlInsteadOf', 'Or paste URL instead of uploading above')}</p>
        }
      </div>

      {/* Cover Image Fit */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.coverImageFit', 'Cover Image Fit')}</h3>
        <div className="flex rounded-lg overflow-hidden border border-neutral-200">
          {([
            { value: 'cover', label: t('admin:ui.articleManagerForm.coverCropToFill', 'Cover (crop to fill)') },
            { value: 'contain', label: t('admin:ui.articleManagerForm.containShowFullImage', 'Contain (show full image)') },
            { value: 'fill', label: t('admin:ui.articleManagerForm.fillStretch', 'Fill (stretch)') },
          ] as const).map((opt, i) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setCoverImageFit(opt.value)}
              className={`flex-1 px-2 py-2 text-[11px] font-medium transition-colors leading-tight text-center ${i > 0 ? 'border-l border-neutral-200' : ''} ${
                coverImageFit === opt.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-neutral-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-1">{t('admin:ui.articleManagerForm.howTheCoverImageFills', 'How the cover image fills the 1200×628 frame')}</p>
      </div>

      {/* SEO Preview */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.seoPreview', 'SEO Preview')}</h3>
        <div className="bg-white border border-neutral-200 rounded-xl p-3 space-y-1">
          <p className="text-xs text-blue-700 font-medium truncate">{title || t('admin:ui.articleManagerForm.articleTitle2', 'Article Title')}</p>
          <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{excerpt || t('admin:ui.articleManagerForm.articleExcerptWillAppearHere', 'Article excerpt will appear here in search results…')}</p>
        </div>
      </div>
    </>
  );
};

export default ArticleCoverSettings;
