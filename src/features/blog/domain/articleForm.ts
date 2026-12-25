/**
 * The admin article form's rules: the choices it offers, the form for a new
 * or a stored article, tags, the field checks and the save body.
 */
import type { ArticleCategory, ArticleDetail, ArticleStatus } from './article';
import { isFullHtmlPage } from './articleContent';

export const ARTICLE_CATEGORIES: { value: ArticleCategory; label: string; color: string }[] = [
  { value: 'guide', label: 'Guide', color: 'bg-blue-100 text-blue-700' },
  { value: 'market', label: 'Market Analysis', color: 'bg-slate-100 text-slate-700' },
  { value: 'investment', label: 'Investment', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'regulation', label: 'Regulation', color: 'bg-amber-100 text-amber-700' },
  { value: 'development', label: 'Development', color: 'bg-violet-100 text-violet-700' },
  { value: 'tourism', label: 'Tourism', color: 'bg-rose-100 text-rose-700' },
  { value: 'lifestyle', label: 'Lifestyle', color: 'bg-pink-100 text-pink-700' },
];

export const ARTICLE_COUNTRIES = [
  { name: 'Albania', code: 'AL', flag: '🇦🇱' },
  { name: 'Bosnia & Herzegovina', code: 'BA', flag: '🇧🇦' },
  { name: 'Bulgaria', code: 'BG', flag: '🇧🇬' },
  { name: 'Croatia', code: 'HR', flag: '🇭🇷' },
  { name: 'Greece', code: 'GR', flag: '🇬🇷' },
  { name: 'Kosovo', code: 'XK', flag: '🇽🇰' },
  { name: 'Montenegro', code: 'ME', flag: '🇲🇪' },
  { name: 'North Macedonia', code: 'MK', flag: '🇲🇰' },
  { name: 'Romania', code: 'RO', flag: '🇷🇴' },
  { name: 'Serbia', code: 'RS', flag: '🇷🇸' },
  { name: 'Slovenia', code: 'SI', flag: '🇸🇮' },
];

import type { CoverFit } from '@/backend/src/contracts/content';

export type { CoverFit };
export const MAX_TAGS = 20;

/** Everything the form edits apart from the body. */
export interface ArticleFields {
  title: string;
  excerpt: string;
  category: string;
  country: string;
  countryCode: string;
  tags: string[];
  coverImageUrl: string;
  coverImagePublicId: string;
  coverImageFit: CoverFit;
  status: ArticleStatus;
  isFeatured: boolean;
}

/** The form's start: its fields, the body, and whether the body is a full page (source mode). */
export interface ArticleFormStart {
  fields: ArticleFields;
  html: string;
  htmlMode: boolean;
}

export const EMPTY_ARTICLE_FIELDS: ArticleFields = {
  title: '', excerpt: '', category: 'guide', country: '', countryCode: '', tags: [], coverImageUrl: '',
  coverImagePublicId: '', coverImageFit: 'cover', status: 'draft', isFeatured: false,
};

export const NEW_ARTICLE: ArticleFormStart = { fields: EMPTY_ARTICLE_FIELDS, html: '', htmlMode: false };

export type StoredArticle = Partial<ArticleDetail> & { coverImagePublicId?: string };

/** The form for a stored article; a full HTML page (own styles, DOCTYPE) opens in source mode. */
export const articleFormFrom = (a: StoredArticle): ArticleFormStart => {
  const html = a.content || '';
  return {
    fields: {
      title: a.title || '',
      excerpt: a.excerpt || '',
      category: a.category || 'guide',
      country: a.country || '',
      countryCode: a.countryCode || '',
      tags: a.tags || [],
      coverImageUrl: a.coverImageUrl || '',
      coverImagePublicId: a.coverImagePublicId || '',
      coverImageFit: a.coverImageFit || 'cover',
      status: a.status || 'draft',
      isFeatured: a.isFeatured || false,
    },
    html,
    htmlMode: isFullHtmlPage(html),
  };
};

/** A typed tag as stored: lower case, letters, digits and single dashes. */
export const cleanTag = (raw: string) =>
  raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

/** The tags with a typed one added, if it is 2–30 characters, new, and there is room. */
export const withTag = (tags: string[], raw: string): string[] => {
  const tag = cleanTag(raw);
  return tag && tag.length >= 2 && tag.length <= 30 && !tags.includes(tag) && tags.length < MAX_TAGS ? [...tags, tag] : tags;
};

/** The body's visible text: no styles, scripts or tags. */
export const articleContentText = (html: string) =>
  html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

export type ArticleFieldErrors = { title?: string; excerpt?: string; content?: string; coverImageUrl?: string };

const coverUrlProblem = (url: string) => {
  if (!url) return '';
  try { new URL(url); return ''; } catch { return 'Cover image URL is not valid.'; }
};

/** What stops the article from being saved, per field (empty when nothing does). */
export const articleFieldErrors = (f: ArticleFields, html: string): ArticleFieldErrors => {
  const errs: ArticleFieldErrors = {};
  const text = articleContentText(html);
  if (!f.title.trim()) errs.title = 'Title is required.';
  else if (f.title.trim().length < 5) errs.title = 'Title must be at least 5 characters.';
  if (!f.excerpt.trim()) errs.excerpt = 'Excerpt is required.';
  else if (f.excerpt.trim().length < 10) errs.excerpt = 'Excerpt must be at least 10 characters.';
  if (!text) errs.content = 'Article body cannot be empty.';
  else if (text.length < 50) errs.content = 'Article body must be at least 50 characters.';
  const urlErr = coverUrlProblem(f.coverImageUrl);
  if (urlErr) errs.coverImageUrl = urlErr;
  return errs;
};

/** The save body; empty optional fields are left out. */
export const articlePayload = (f: ArticleFields, content: string, status: ArticleStatus) => ({
  title: f.title.trim(),
  excerpt: f.excerpt.trim(),
  content,
  category: f.category as ArticleCategory,
  tags: f.tags,
  country: f.country || undefined,
  countryCode: f.countryCode || undefined,
  coverImageUrl: f.coverImageUrl || undefined,
  coverImagePublicId: f.coverImagePublicId || undefined,
  coverImageFit: f.coverImageFit,
  status,
  isFeatured: f.isFeatured,
});

/** A failed save's message: an API error shows the server's, any other error its own. */
export const saveFailureMessage = (err: unknown): string => {
  const apiError = err as { statusCode?: number; details?: { message?: string } } | null;
  if (apiError?.statusCode) return apiError.details?.message || 'Failed to save article';
  return err instanceof Error ? err.message : 'Error saving article';
};
