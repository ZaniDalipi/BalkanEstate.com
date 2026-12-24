/**
 * Blog article business rules. Pure: no Express, no Mongoose.
 *
 * Every rule here was moved verbatim from the former route handlers
 * (`routes/articleRoutes.ts`, `modules/administration/presentation/adminRoutes.ts`), including the quirks
 * the admin form depends on (see `articlePatch`). The contract tests in
 * `../__tests__/content.contract.test.ts` pin the resulting API behaviour.
 */

export const ARTICLE_CATEGORIES = [
  'market', 'investment', 'regulation', 'development', 'tourism', 'guide', 'lifestyle',
] as const;
export const ARTICLE_STATUSES = ['draft', 'published'] as const;
export const COVER_FITS = ['cover', 'contain', 'fill'] as const;

export type ArticleCategory = typeof ARTICLE_CATEGORIES[number];
export type ArticleStatus = typeof ARTICLE_STATUSES[number];
export type CoverFit = typeof COVER_FITS[number];

const CATEGORY_SET: ReadonlySet<unknown> = new Set(ARTICLE_CATEGORIES);
const STATUS_SET: ReadonlySet<unknown> = new Set(ARTICLE_STATUSES);
const FIT_SET: ReadonlySet<unknown> = new Set(COVER_FITS);

export const isArticleCategory = (v: unknown): v is ArticleCategory => CATEGORY_SET.has(v);
export const isArticleStatus = (v: unknown): v is ArticleStatus => STATUS_SET.has(v);
export const isCoverFit = (v: unknown): v is CoverFit => typeof v === 'string' && FIT_SET.has(v);

/** Public slugs are lowercase letters, digits and hyphens. Anything else is "not found". */
export const isValidSlug = (slug: string): boolean => /^[a-z0-9-]{1,200}$/.test(slug);

// ── Paging ─────────────────────────────────────────────────────────────────

export interface Paging { page: number; limit: number; skip: number }

/** Public lists: page ≥ 1, limit 1–50, default 12. */
export const publicPaging = (page: unknown, limit: unknown): Paging => {
  const p = Math.max(1, parseInt(String(page ?? '1'), 10) || 1);
  const l = Math.min(50, Math.max(1, parseInt(String(limit ?? '12'), 10) || 12));
  return { page: p, limit: l, skip: (p - 1) * l };
};

/** Admin lists: page ≥ 1, limit ≤ 100, default 20 (no lower clamp, as before). */
export const adminPaging = (page: unknown, limit: unknown): Paging => {
  const p = Math.max(1, parseInt(String(page ?? '1'), 10) || 1);
  const l = Math.min(100, parseInt(String(limit ?? '20'), 10) || 20);
  return { page: p, limit: l, skip: (p - 1) * l };
};

export const pagination = (paging: Paging, total: number) => ({
  page: paging.page,
  limit: paging.limit,
  total,
  totalPages: Math.ceil(total / paging.limit),
});

// ── Public list criteria ───────────────────────────────────────────────────

export interface PublicArticleCriteria {
  country?: string;
  category?: ArticleCategory;
  tag?: string;
  featured?: true;
  /** Literal text to find in title or excerpt (escaping is the persistence layer's job). */
  search?: string;
}

/** Read the public list filters from untrusted query values. */
export const publicArticleCriteria = (query: Record<string, unknown>): PublicArticleCriteria => {
  const { country, category, tag, featured, search } = query;
  const criteria: PublicArticleCriteria = {};
  if (typeof country === 'string' && country && country !== 'All') criteria.country = country.substring(0, 100);
  if (typeof category === 'string' && isArticleCategory(category)) criteria.category = category;
  if (typeof tag === 'string' && tag) criteria.tag = tag.substring(0, 50);
  if (featured === 'true') criteria.featured = true;
  if (typeof search === 'string' && search.trim().length > 0) criteria.search = search.trim().substring(0, 100);
  return criteria;
};

// ── Admin create / update / publish ────────────────────────────────────────

export interface ArticleFields {
  title: string;
  content: unknown;
  excerpt: string;
  category: ArticleCategory;
  tags: string[];
  country?: string;
  countryCode?: string;
  coverImageUrl?: string;
  coverImageFit: CoverFit;
  status: ArticleStatus;
  isFeatured: boolean;
  publishedAt?: Date;
}

export type DraftResult =
  | { ok: true; fields: ArticleFields }
  | { ok: false; message: string };

const cleanTags = (tags: unknown): string[] | undefined =>
  Array.isArray(tags) ? tags.filter((t): t is string => typeof t === 'string').slice(0, 20) : undefined;
const cleanCountry = (v: unknown) => (v ? String(v).trim().substring(0, 100) : undefined);
const cleanCountryCode = (v: unknown) => (v ? String(v).trim().toUpperCase().substring(0, 2) : undefined);

/** Validate and normalise a new article from the admin form. */
export const articleDraft = (body: Record<string, unknown>, now: Date): DraftResult => {
  const { title, content, excerpt, category, tags, country, countryCode, coverImageUrl, coverImageFit, status, isFeatured } = body;
  const missing = [!title && 'title', !content && 'content', !excerpt && 'excerpt'].filter(Boolean);
  if (missing.length > 0) return { ok: false, message: `Missing required fields: ${missing.join(', ')}` };

  const finalStatus: ArticleStatus = isArticleStatus(status) ? status : 'draft';
  return {
    ok: true,
    fields: {
      title: String(title).trim(),
      content,
      excerpt: String(excerpt).trim(),
      category: isArticleCategory(category) ? category : 'guide',
      tags: cleanTags(tags) ?? [],
      country: cleanCountry(country),
      countryCode: cleanCountryCode(countryCode),
      coverImageUrl: coverImageUrl ? String(coverImageUrl).trim() : undefined,
      coverImageFit: isCoverFit(coverImageFit) ? coverImageFit : 'cover',
      status: finalStatus,
      isFeatured: isFeatured === true,
      ...(finalStatus === 'published' ? { publishedAt: now } : {}),
    },
  };
};

export interface PublishState { status: ArticleStatus; publishedAt?: Date | null }

/**
 * The changes an admin PATCH makes. Keys present in the result are assigned,
 * even when the value is `undefined` (that clears the field).
 *
 * Quirk kept on purpose: `country` and `countryCode` are always assigned, so a
 * PATCH that omits them clears them. The admin form always sends both.
 */
export const articlePatch = (
  body: Record<string, unknown>,
  current: PublishState,
  now: Date,
): Record<string, unknown> => {
  const { title, content, excerpt, category, tags, country, countryCode, coverImageUrl, coverImagePublicId, coverImageFit, status, isFeatured } = body;
  const changes: Record<string, unknown> = {};
  if (title && typeof title === 'string') changes.title = title.trim();
  if (content) changes.content = content;
  if (excerpt && typeof excerpt === 'string') changes.excerpt = excerpt.trim();
  if (category && isArticleCategory(category)) changes.category = category;
  const cleanedTags = cleanTags(tags);
  if (cleanedTags) changes.tags = cleanedTags;
  changes.country = cleanCountry(country);
  changes.countryCode = cleanCountryCode(countryCode);
  if (coverImageUrl !== undefined) changes.coverImageUrl = coverImageUrl ? String(coverImageUrl).trim() : undefined;
  if (coverImagePublicId !== undefined) changes.coverImagePublicId = coverImagePublicId || undefined;
  if (isCoverFit(coverImageFit)) changes.coverImageFit = coverImageFit;
  if (isFeatured !== undefined) changes.isFeatured = isFeatured === true;
  if (isArticleStatus(status) && status !== current.status) {
    changes.status = status;
    if (status === 'published' && !current.publishedAt) changes.publishedAt = now;
  }
  return changes;
};

/** Publish ↔ unpublish. The first publish date is kept when re-publishing. */
export const togglePublish = (current: PublishState, now: Date): PublishState =>
  current.status === 'published'
    ? { status: 'draft', publishedAt: current.publishedAt }
    : { status: 'published', publishedAt: current.publishedAt || now };
