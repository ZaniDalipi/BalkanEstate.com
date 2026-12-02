/**
 * Article use cases for readers and admins. Orchestrates the domain rules,
 * persistence and media; knows nothing about Express.
 */
import { AppError } from '../../../shared/http';
import {
  adminPaging, articleDraft, articlePatch, isValidSlug, pagination, publicArticleCriteria, publicPaging, togglePublish,
} from '../domain/articleRules';
import { articleRepository } from '../infrastructure/articleRepository';
import { mediaGateway } from '../infrastructure/mediaGateway';

type Query = Record<string, unknown>;

const ARTICLE_NOT_FOUND = 'Article not found';

/** Turn schema errors from a save into the responses the admin form expects. */
const saveErrorToAppError = (err: unknown, mapDuplicateSlug: boolean): unknown => {
  const e = err as { name?: string; code?: number; errors?: Record<string, { message: string }> };
  if (e?.name === 'ValidationError') {
    const fields = Object.values(e.errors || {}).map(x => x.message).join(', ');
    return AppError.badRequest(fields || 'Validation failed', { code: 'VALIDATION_ERROR' });
  }
  if (mapDuplicateSlug && e?.code === 11000) {
    return AppError.conflict('An article with this slug already exists', { code: 'DUPLICATE_SLUG' });
  }
  return err;
};

export const articleService = {
  // ── Readers ──────────────────────────────────────────────────────────────

  async listPublished(query: Query) {
    const paging = publicPaging(query.page, query.limit);
    const { articles, total } = await articleRepository.listPublished(publicArticleCriteria(query), paging);
    return { articles, pagination: pagination(paging, total) };
  },

  async categories() {
    const rows = await articleRepository.countPublishedBy('category');
    return rows.map(c => ({ name: c._id, count: c.count }));
  },

  async countries() {
    const rows = await articleRepository.countPublishedBy('country');
    return rows.filter(c => c._id).map(c => ({ name: c._id, count: c.count }));
  },

  topTags: () => articleRepository.topPublishedTags(),

  /** A published article; malformed slugs and drafts are "not found". */
  async getPublished(slug: string) {
    if (!isValidSlug(slug)) throw AppError.notFound(ARTICLE_NOT_FOUND);
    const article = await articleRepository.findPublishedBySlug(slug);
    if (!article) throw AppError.notFound(ARTICLE_NOT_FOUND);
    return article;
  },

  /** Count one view. Malformed slugs and drafts are ignored. */
  async recordView(slug: string): Promise<void> {
    if (isValidSlug(slug)) await articleRepository.incrementViews(slug);
  },

  // ── Admins ───────────────────────────────────────────────────────────────

  async listAll(query: Query) {
    const paging = adminPaging(query.page, query.limit);
    const status = typeof query.status === 'string' && query.status ? query.status : undefined;
    const { articles, total } = await articleRepository.listAll(status, paging);
    return { articles, pagination: pagination(paging, total) };
  },

  async getForEditing(id: string) {
    const article = await articleRepository.findForEditing(id);
    if (!article) throw AppError.notFound(ARTICLE_NOT_FOUND);
    return article;
  },

  async create(body: Query, authorId: unknown) {
    const draft = articleDraft(body, new Date());
    if (draft.ok === false) throw AppError.badRequest(draft.message);
    try {
      return await articleRepository.create({ ...draft.fields, author: authorId });
    } catch (err) {
      throw saveErrorToAppError(err, true);
    }
  },

  async update(id: string, body: Query) {
    const article = await articleRepository.findDocument(id);
    if (!article) throw AppError.notFound(ARTICLE_NOT_FOUND);
    Object.assign(article, articlePatch(body, article, new Date()));
    try {
      await article.save();
    } catch (err) {
      throw saveErrorToAppError(err, false);
    }
    return article;
  },

  async togglePublish(id: string) {
    const article = await articleRepository.findDocument(id);
    if (!article) throw AppError.notFound(ARTICLE_NOT_FOUND);
    const next = togglePublish(article, new Date());
    article.status = next.status;
    if (next.publishedAt) article.publishedAt = next.publishedAt;
    await article.save();
    return article;
  },

  /** Delete the article and its stored cover. */
  async remove(id: string): Promise<void> {
    const article = await articleRepository.findDocument(id);
    if (!article) throw AppError.notFound(ARTICLE_NOT_FOUND);
    if (article.coverImagePublicId) await mediaGateway.deleteImage(article.coverImagePublicId);
    await article.deleteOne();
  },

  uploadImage: (buffer: Buffer, userId: string) => mediaGateway.uploadArticleImage(buffer, userId),
};
