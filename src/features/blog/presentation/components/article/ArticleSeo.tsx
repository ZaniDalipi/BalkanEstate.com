import React from 'react';
import { Helmet } from 'react-helmet-async';
import type { ArticleDetail } from '../../../domain/article';

interface ArticleSeoProps {
  article: ArticleDetail;
  /** Canonical URL of the article. */
  shareUrl: string;
}

/** Title, description, canonical link, Open Graph, Twitter card and Article JSON-LD. */
const ArticleSeo: React.FC<ArticleSeoProps> = ({ article, shareUrl }) => {
  const pageTitle = `${article.title} | BalkanEstate Blog`;
  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={article.excerpt} />
      <link rel="canonical" href={shareUrl} />
      {/* Open Graph */}
      <meta property="og:title" content={article.title} />
      <meta property="og:description" content={article.excerpt} />
      <meta property="og:type" content="article" />
      <meta property="og:url" content={shareUrl} />
      {article.coverImageUrl && <meta property="og:image" content={article.coverImageUrl} />}
      <meta property="og:site_name" content="BalkanEstate" />
      {article.publishedAt && <meta property="article:published_time" content={article.publishedAt} />}
      {article.tags?.map(tag => <meta key={tag} property="article:tag" content={tag} />)}
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={article.title} />
      <meta name="twitter:description" content={article.excerpt} />
      {article.coverImageUrl && <meta name="twitter:image" content={article.coverImageUrl} />}
      <meta name="twitter:site" content="@balkanestate" />
      {/* Open Graph image dimensions */}
      {article.coverImageUrl && <meta property="og:image:width" content="1200" />}
      {article.coverImageUrl && <meta property="og:image:height" content="628" />}
      {article.coverImageUrl && <meta property="og:image:type" content="image/jpeg" />}
      {/* JSON-LD structured data — improves link previews and rich snippets */}
      <script type="application/ld+json">{JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.excerpt,
        ...(article.coverImageUrl ? { image: [article.coverImageUrl] } : {}),
        ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
        dateModified: article.updatedAt || article.publishedAt,
        author: { '@type': 'Person', name: article.author?.name || 'BalkanEstate' },
        publisher: {
          '@type': 'Organization',
          name: 'BalkanEstate',
          logo: { '@type': 'ImageObject', url: `${typeof window !== 'undefined' ? window.location.origin : ''}/logo.png` },
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': shareUrl },
        keywords: article.tags?.join(', '),
      })}</script>
    </Helmet>
  );
};

export default ArticleSeo;
