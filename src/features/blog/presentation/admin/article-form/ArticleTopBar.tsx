import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleForm } from './useArticleForm';

/** The top bar: close, the form's name, and the Write / Preview switch. */
const ArticleTopBar: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { onClose, articleId, activeSection, setActiveSection } = f;
  return (
    <div className="flex items-center justify-between bg-white border-b border-neutral-200 px-4 sm:px-6 py-3 flex-shrink-0">
      <div className="flex items-center gap-4">
        <button
          onClick={onClose}
          className="text-slate-500 hover:text-slate-900 transition-colors p-1"
          aria-label={t('admin:ui.articleManagerForm.close', 'Close')}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <span className="text-sm font-semibold text-slate-900">
          {articleId ? t('admin:ui.articleManagerForm.editArticle', 'Edit Article') : t('admin:ui.articleManagerForm.newArticle', 'New Article')}
        </span>
        <div className="hidden sm:flex items-center bg-neutral-100 rounded-lg p-0.5">
          {(['write', 'preview'] as const).map(s => (
            <button
              key={s}
              onClick={() => setActiveSection(s)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${activeSection === s ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

    </div>
  );
};

export default ArticleTopBar;
