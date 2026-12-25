import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleForm } from './useArticleForm';

/** The title and the excerpt, with their counters and field errors. */
const ArticleTitleFields: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { title, setTitle, excerpt, setExcerpt, fieldErrors, setFieldErrors } = f;
  return (
    <>
      <textarea
        value={title}
        onChange={e => { setTitle(e.target.value); if (fieldErrors.title) setFieldErrors(p => ({ ...p, title: undefined })); }}
        placeholder={t('admin:ui.articleManagerForm.articleTitle', 'Article title…')}
        rows={2}
        maxLength={120}
        className={`w-full text-3xl sm:text-4xl font-bold text-slate-900 placeholder:text-neutral-300 border-none outline-none resize-none leading-tight ${fieldErrors.title ? 'border-b-2 border-red-400 pb-1' : 'mb-1'}`}
      />
      <div className="flex items-center justify-between mb-3">
        {fieldErrors.title
          ? <p className="text-xs text-red-500">{fieldErrors.title}</p>
          : <span />}
        <span className={`text-[11px] ${title.length > 100 ? 'text-amber-500' : 'text-slate-300'}`}>{title.length}/120</span>
      </div>

      {/* Excerpt */}
      <textarea
        value={excerpt}
        onChange={e => { setExcerpt(e.target.value); if (fieldErrors.excerpt) setFieldErrors(p => ({ ...p, excerpt: undefined })); }}
        placeholder={t('admin:ui.articleManagerForm.writeAShortExcerptShown', 'Write a short excerpt (shown in listing cards)…')}
        rows={2}
        maxLength={500}
        className={`w-full text-base text-slate-500 placeholder:text-neutral-300 border-none outline-none resize-none leading-relaxed ${fieldErrors.excerpt ? 'border-b-2 border-red-400 pb-1' : 'mb-1'}`}
      />
      <div className="flex items-center justify-between mb-5">
        {fieldErrors.excerpt
          ? <p className="text-xs text-red-500">{fieldErrors.excerpt}</p>
          : <span />}
        <span className={`text-[11px] ${excerpt.length > 450 ? 'text-amber-500' : 'text-slate-300'}`}>{excerpt.length}/500</span>
      </div>
    </>
  );
};

export default ArticleTitleFields;
