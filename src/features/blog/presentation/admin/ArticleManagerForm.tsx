import React from 'react';
import { useTranslation } from 'react-i18next';
import { articleFormFrom, NEW_ARTICLE } from '../../domain/articleForm';
import { useAdminArticle } from '../hooks/useAdminArticle';
import ArticleFormBody from './article-form/ArticleFormBody';

interface ArticleManagerFormProps {
  articleId: string | null;
  onClose: () => void;
}

/**
 * The admin article editor. An existing article loads first; the form then
 * starts from it once, so a later reload never drops unsaved edits. When the
 * load fails the form opens empty with the reason shown.
 */
const ArticleManagerForm: React.FC<ArticleManagerFormProps> = ({ articleId, onClose }) => {
  const { t } = useTranslation();
  const stored = useAdminArticle(articleId);

  if (articleId !== null && stored.isLoading) {
    return (
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-10 flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
          <p className="text-slate-600 font-medium">{t('admin:ui.articleManagerForm.loadingArticle', 'Loading article…')}</p>
        </div>
      </div>
    );
  }

  const article = stored.data?.article;
  const start = article ? articleFormFrom(article) : NEW_ARTICLE;
  const loadError = articleId !== null && !article
    ? t('admin:ui.articleManagerForm.failedToLoadArticleFor', 'Failed to load article for editing.')
    : '';

  return <ArticleFormBody key={articleId ?? 'new'} articleId={articleId} start={start} loadError={loadError} onClose={onClose} />;
};

export default ArticleManagerForm;
