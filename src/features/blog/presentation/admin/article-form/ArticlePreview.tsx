import React from 'react';
import { useTranslation } from 'react-i18next';
import { ARTICLE_CATEGORIES, ARTICLE_COUNTRIES } from '../../../domain/articleForm';
import type { ArticleForm } from './useArticleForm';
import { sanitizeArticleHtml } from '@/src/shared/utils/sanitize';

/** The article as readers will see it: cover, country and category, title, excerpt, tags and body. */
const ArticlePreview: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { coverImageUrl, country, category, title, excerpt, tags, htmlMode, htmlSource, previewContent } = f;
  const selectedCategory = ARTICLE_CATEGORIES.find(c => c.value === category);
  const selectedCountryObj = ARTICLE_COUNTRIES.find(c => c.name === country);
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
      {coverImageUrl && (
        <img src={coverImageUrl} alt={t('admin:ui.articleManagerForm.cover', 'Cover')} className="w-full h-64 object-cover rounded-2xl mb-8" />
      )}
      <div className="flex flex-wrap items-center gap-2 mb-4 text-sm text-slate-500">
        {selectedCountryObj && (
          <span className="flex items-center gap-1">{selectedCountryObj.flag} {t(`common:countryByCode.${selectedCountryObj.code}`, selectedCountryObj.name)}</span>
        )}
        {selectedCountryObj && selectedCategory && <span>·</span>}
        {selectedCategory && (
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${selectedCategory.color}`}>
            {t(`admin:lists.articleCategories.${selectedCategory.value}`, selectedCategory.label)}
          </span>
        )}
      </div>
      <h1 className="text-4xl font-bold text-slate-900 mb-4 leading-tight">
        {title || <span className="text-neutral-300">{t('admin:ui.articleManagerForm.articleTitle', 'Article title…')}</span>}
      </h1>
      <p className="text-lg text-slate-500 mb-6 leading-relaxed">
        {excerpt || <span className="text-neutral-300">{t('admin:ui.articleManagerForm.excerpt', 'Excerpt…')}</span>}
      </p>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          {tags.map(t => (
            <span key={t} className="px-3 py-1 bg-neutral-100 text-slate-600 text-sm rounded-full">#{t}</span>
          ))}
        </div>
      )}
      <div className="border-t border-neutral-100 mb-8" />
      {htmlMode ? (
        htmlSource.trim() ? (
          <iframe
            srcDoc={htmlSource}
            sandbox="allow-same-origin"
            className="w-full border border-neutral-200 rounded-2xl"
            style={{ height: '75vh', minHeight: '400px' }}
            title={t('admin:ui.articleManagerForm.htmlPagePreview', 'HTML Page Preview')}
          />
        ) : (
          <p className="text-neutral-300 text-sm">{t('admin:ui.articleManagerForm.pasteHtmlInTheEditor', 'Paste HTML in the editor to see the preview…')}</p>
        )
      ) : (
        <div
          className="prose prose-slate max-w-none [&_h1]:text-3xl [&_h2]:text-2xl [&_h3]:text-xl [&_blockquote]:border-l-4 [&_blockquote]:border-blue-400 [&_blockquote]:pl-4 [&_blockquote]:italic [&_img]:rounded-xl"
          dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(previewContent) || '<p class="text-neutral-300">Start writing to see the preview…</p>' }}
        />
      )}
    </div>
  );
};

export default ArticlePreview;
