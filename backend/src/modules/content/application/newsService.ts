/**
 * News use cases for readers and admins.
 */
import { AppError } from '../../../shared/http';
import { adminPaging, pagination, publicPaging } from '../domain/articleRules';
import { adminNewsCriteria, publicNewsCriteria } from '../domain/newsRules';
import { newsRepository } from '../infrastructure/newsRepository';
import { mediaGateway } from '../infrastructure/mediaGateway';

type Query = Record<string, unknown>;

export const newsService = {
  async listPublic(query: Query) {
    const paging = publicPaging(query.page, query.limit);
    const { articles, total } = await newsRepository.list(publicNewsCriteria(query), paging);
    return { articles, pagination: pagination(paging, total) };
  },

  async countries() {
    const rows = await newsRepository.countByCountry();
    return rows.map(c => ({ name: c._id, count: c.count }));
  },

  async listForAdmin(query: Query) {
    const paging = adminPaging(query.page, query.limit);
    const { articles, total } = await newsRepository.list(adminNewsCriteria(query), paging);
    return { articles, pagination: pagination(paging, total) };
  },

  /** Delete a news item and its stored cover. */
  async remove(id: string): Promise<void> {
    const item = await newsRepository.findDocument(id);
    if (!item) throw AppError.notFound('News article not found');
    if (item.coverImagePublicId) await mediaGateway.deleteImage(item.coverImagePublicId);
    await item.deleteOne();
  },
};
