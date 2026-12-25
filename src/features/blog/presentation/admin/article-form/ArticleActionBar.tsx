import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleForm } from './useArticleForm';

/** The bottom bar: the error or "Saved", Save Draft, and Publish / Update. */
const ArticleActionBar: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { error, saveSuccess, loading, status, handleSubmit } = f;
  return (
    <div className="flex-shrink-0 bg-white border-t border-neutral-200 px-6 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        {error && (
          <span className="text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded-full truncate max-w-sm">
            {error}
          </span>
        )}
        {saveSuccess && (
          <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            {t('admin:ui.articleManagerForm.saved', 'Saved')}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => handleSubmit('draft')}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-50 transition-colors"
        >
          {t('admin:ui.articleManagerForm.saveDraft', 'Save Draft')}
        </button>
        <button
          onClick={() => handleSubmit('published')}
          disabled={loading}
          className="px-5 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50 transition-colors flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {t('admin:ui.articleManagerForm.saving', 'Saving…')}
            </>
          ) : status === 'published' ? t('admin:ui.articleManagerForm.update', 'Update') : t('admin:ui.articleManagerForm.publish', 'Publish')}
        </button>
      </div>
    </div>
  );
};

export default ArticleActionBar;
