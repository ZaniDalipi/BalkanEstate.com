import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import { cn } from '@/lib/utils';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { relatedArticles } from '../../domain/articleQuery';
import { canonicalUrl, shareLinks } from '../../domain/articleSharing';
import { useArticle } from '../hooks/useArticle';
import { useArticles } from '../hooks/useArticles';
import { useArticleView } from '../hooks/useArticleView';
import { useReadingProgress } from '../hooks/useReadingProgress';
import ArticleCard from '../components/ArticleCard';
import ArticleBody from '../components/article/ArticleBody';
import ArticleHeader from '../components/article/ArticleHeader';
import ArticleSeo from '../components/article/ArticleSeo';
import ArticleSkeleton from '../components/article/ArticleSkeleton';
import { ShareButtons } from '../components/article/ShareButtons';

interface ArticlePageProps {
  slug: string;
  onTagClick?: (tag: string) => void;
}

const currentUrl = () => (typeof window === 'undefined' ? '' : canonicalUrl(window.location));

/** One article: SEO head, reading progress, header, body, sharing and related reading. */
const ArticlePage: React.FC<ArticlePageProps> = ({ slug, onTagClick }) => {
  const { t } = useTranslation('blog');
  const { article, isLoading, error } = useArticle(slug);
  const contentRef = useRef<HTMLDivElement>(null);
  const progress = useReadingProgress(contentRef);
  const [copied, setCopied] = useState(false);
  useArticleView(slug);

  // Related articles: same category, excluding this one
  const { articles: sameCategory } = useArticles({ category: article?.category, limit: 3, page: 1 });
  const related = relatedArticles(sameCategory, slug);

  const goBack = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    navigate(paths.blog());
  }, []);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(currentUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable; nothing to do.
    }
  }, []);

  const nativeShare = useCallback(async (title: string, url: string) => {
    if (!navigator.share) return;
    try {
      await navigator.share({ title, url });
    } catch {
      // User dismissed — no-op
    }
  }, []);

  if (isLoading) return <ArticleSkeleton />;

  if (error || !article) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center max-w-sm px-4">
          <SoftIcon name="search" className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-slate-900 mb-2">{t('articleNotFound', 'Article not found')}</h1>
          <p className="text-sm text-slate-500 mb-5">{t('articleNotFoundDesc', 'This article may have been moved or deleted.')}</p>
          <button
            onClick={goBack}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-700 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t('backToBlog', 'Back to Blog')}
          </button>
        </div>
      </div>
    );
  }

  const shareUrl = currentUrl();
  const shareBar = (
    <ShareButtons
      links={shareLinks(article.title, shareUrl)}
      copied={copied}
      onCopy={copyLink}
      onNativeShare={() => nativeShare(article.title, shareUrl)}
    />
  );

  return (
    <>
      <ArticleSeo article={article} shareUrl={shareUrl} />

      {/* Reading progress bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-0.5 bg-neutral-200">
        <motion.div
          className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 origin-left"
          style={{ scaleX: progress / 100 }}
          transition={{ ease: 'linear' }}
        />
      </div>

      <article className="min-h-screen bg-white" ref={contentRef}>
        {/* ── Hero Image ─────────────────────────────────────────────────────── */}
        {article.coverImageUrl ? (
          <div className="w-full aspect-[1200/628] overflow-hidden bg-slate-100">
            <motion.img
              src={article.coverImageUrl}
              alt={article.title}
              className={cn(
                'w-full h-full object-center',
                article.coverImageFit === 'contain'
                  ? 'object-contain bg-slate-100'
                  : article.coverImageFit === 'fill'
                  ? 'object-fill'
                  : 'object-cover',
              )}
              initial={{ scale: 1.05, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </div>
        ) : (
          <div className="w-full h-24 sm:h-32 bg-gradient-to-br from-slate-800 to-slate-900" />
        )}

        <ArticleHeader article={article} onBack={goBack} onTagClick={onTagClick} shareBar={shareBar} />

        <ArticleBody content={article.content} />

        {/* ── Bottom share + back ─────────────────────────────────────────────── */}
        <div className="border-t border-neutral-100 py-10 bg-slate-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-3">{t('blog:ui.articlePage.shareThisArticle', 'Share this article')}</p>
                {shareBar}
              </div>
              <button
                onClick={goBack}
                className="self-start sm:self-auto inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors group flex-shrink-0"
              >
                <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                {t('backToBlog', 'Back to Blog')}
              </button>
            </div>
          </div>
        </div>

        {/* ── Related Articles ────────────────────────────────────────────────── */}
        {related.length > 0 && (
          <section className="py-12 sm:py-16 bg-white border-t border-neutral-100">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <h2 className="text-xl font-bold text-slate-900 mb-8">{t('relatedArticles', 'Related Articles')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {related.map((a, i) => (
                  <ArticleCard key={a._id} article={a} index={i} t={t as (key: string, fallback?: string) => string} onTagClick={onTagClick} />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </>
  );
};

export default ArticlePage;
