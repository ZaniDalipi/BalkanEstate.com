/**
 * Article persistence (Mongoose). The only file in the module that queries
 * the `Article` model. Queries, projections and sort orders are unchanged
 * from the former route handlers.
 */
import Article from '../../../models/Article';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import type { Paging, PublicArticleCriteria } from '../domain/articleRules';

/** Author fields shown to readers. */
const PUBLIC_AUTHOR = 'name avatarUrl avatarOptions gender';
/** Author fields shown in the admin panel. */
const ADMIN_AUTHOR = 'name email';

const publishedFilter = (criteria: PublicArticleCriteria): Record<string, unknown> => {
  const filter: Record<string, unknown> = { status: 'published' };
  if (criteria.country) filter.country = criteria.country;
  if (criteria.category) filter.category = criteria.category;
  if (criteria.tag) filter.tags = criteria.tag;
  if (criteria.featured) filter.isFeatured = true;
  if (criteria.search) {
    const safe = escapeRegex(criteria.search);
    filter.$or = [
      { title: { $regex: safe, $options: 'i' } },
      { excerpt: { $regex: safe, $options: 'i' } },
    ];
  }
  return filter;
};

export const articleRepository = {
  async listPublished(criteria: PublicArticleCriteria, paging: Paging) {
    const filter = publishedFilter(criteria);
    const [articles, total] = await Promise.all([
      Article.find(filter)
        .populate('author', PUBLIC_AUTHOR)
        .sort({ isFeatured: -1, publishedAt: -1 })
        .skip(paging.skip)
        .limit(paging.limit)
        .select('-content -coverImagePublicId')
        .lean(),
      Article.countDocuments(filter),
    ]);
    return { articles, total };
  },

  /** Published-article counts per value of `field`, most first. */
  countPublishedBy(field: 'category' | 'country') {
    return Article.aggregate<{ _id: string | null; count: number }>([
      { $match: { status: 'published' } },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
  },

  /** The 50 most used tags on published articles. */
  async topPublishedTags(): Promise<string[]> {
    const rows = await Article.aggregate<{ _id: string }>([
      { $match: { status: 'published' } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 },
    ]);
    return rows.map(r => r._id);
  },

  findPublishedBySlug(slug: string) {
    return Article.findOne({ slug, status: 'published' }).populate('author', PUBLIC_AUTHOR).lean();
  },

  async incrementViews(slug: string): Promise<void> {
    await Article.updateOne({ slug, status: 'published' }, { $inc: { viewCount: 1 } });
  },

  async listAll(status: string | undefined, paging: Paging) {
    const filter: Record<string, unknown> = status ? { status } : {};
    const [articles, total] = await Promise.all([
      Article.find(filter)
        .populate('author', ADMIN_AUTHOR)
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(paging.skip)
        .limit(paging.limit)
        .lean(),
      Article.countDocuments(filter),
    ]);
    return { articles, total };
  },

  findForEditing(id: string) {
    return Article.findById(id).populate('author', ADMIN_AUTHOR).lean();
  },

  /** A live document, for changes that go through the schema hooks (slug, readTime). */
  findDocument(id: string) {
    return Article.findById(id);
  },

  async create(fields: Record<string, unknown>) {
    const article = new Article(fields);
    await article.save();
    return article;
  },
};

export type ArticleDocument = NonNullable<Awaited<ReturnType<typeof articleRepository.findDocument>>>;
