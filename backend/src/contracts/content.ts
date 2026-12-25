/**
 * Blog articles and news as the API sends and accepts them: one definition for
 * the API (`modules/content`), the web app (`src/features/blog`) and the
 * Cloudflare functions (`functions/`). See contracts/README.md.
 */

import type { Gender } from './common';

/** Every category, in the order the filters show them. */
export const ARTICLE_CATEGORIES = [
  'market', 'investment', 'regulation', 'development', 'tourism', 'guide', 'lifestyle',
] as const;
export const ARTICLE_STATUSES = ['draft', 'published'] as const;
/** How the cover photo fills its frame. */
export const COVER_FITS = ['cover', 'contain', 'fill'] as const;

export type ArticleCategory = typeof ARTICLE_CATEGORIES[number];
export type ArticleStatus = typeof ARTICLE_STATUSES[number];
export type CoverFit = typeof COVER_FITS[number];

/** The populated `author` of an article. */
export interface ArticleAuthorDTO {
  _id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  /** Their generated character, shown when there is no uploaded photo. */
  avatarOptions?: string;
  gender?: Gender;
}

/** An article in a list (`GET /api/articles`). */
export interface ArticleListItemDTO {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: ArticleCategory;
  tags: string[];
  country?: string;
  countryCode?: string;
  coverImageUrl?: string;
  coverImageFit?: CoverFit;
  author: ArticleAuthorDTO;
  /** ISO date. */
  publishedAt?: string;
  readTime?: number;
  isFeatured: boolean;
  viewCount: number;
}

/** One article (`GET /api/articles/:slug` sends `{ article }`). */
export interface ArticleDetailDTO extends ArticleListItemDTO {
  content: string;
  status: ArticleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationDTO {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** `GET /api/articles`. */
export interface ArticlesPageDTO {
  articles: ArticleListItemDTO[];
  pagination: PaginationDTO;
}

/** A row of `GET /api/articles/categories` or `/countries`. */
export interface ArticleFacetDTO { name: string; count: number }

/** A row of the admin list (`GET /api/admin/articles`). */
export interface AdminArticleRowDTO {
  _id: string;
  title: string;
  category: string;
  country?: string;
  status: ArticleStatus;
  publishedAt?: string;
  viewCount: number;
  createdAt?: string;
}

export interface AdminArticlesPageDTO {
  articles: AdminArticleRowDTO[];
  pagination?: PaginationDTO;
}

/** What the admin article form sends (`POST` / `PUT /api/admin/articles`). */
export interface ArticlePayloadDTO {
  title: string;
  excerpt: string;
  content: string;
  category: ArticleCategory;
  tags: string[];
  country?: string;
  countryCode?: string;
  coverImageUrl?: string;
  coverImagePublicId?: string;
  coverImageFit: CoverFit;
  status: ArticleStatus;
  isFeatured: boolean;
}

/** A news item (`GET /api/news`). */
export interface NewsItemDTO {
  id?: string;
  _id?: string;
  title: string;
  excerpt: string;
  country: string;
  countryCode: string;
  source: string;
  sourceUrl: string;
  coverImageUrl?: string;
  category: string;
  publishedAt: string;
}
