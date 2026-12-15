/**
 * News persistence (Mongoose) and the City Gallery read used for covers.
 * Queries are unchanged from the former routes and `services/newsService.ts`.
 */
import News from '../../../models/News';
import CityShowcase from '../../../models/CityShowcase';
import type { Paging } from '../domain/articleRules';
import type { NewsCriteria } from '../domain/newsRules';
import type { GalleryCity } from '../domain/newsCover';

export interface NewNewsItem {
  title: string;
  excerpt: string;
  country: string;
  countryCode: string;
  source: string;
  sourceUrl: string;
  category: string;
  publishedAt: Date;
  fetchedAt: Date;
  coverImageUrl?: string;
}

export const newsRepository = {
  async list(criteria: NewsCriteria, paging: Paging) {
    const filter: Record<string, unknown> = { ...criteria };
    const [articles, total] = await Promise.all([
      News.find(filter).sort({ publishedAt: -1 }).skip(paging.skip).limit(paging.limit).lean(),
      News.countDocuments(filter),
    ]);
    return { articles, total };
  },

  countByCountry() {
    return News.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
  },

  findDocument(id: string) {
    return News.findById(id);
  },

  async existsWithSourceUrl(sourceUrl: string): Promise<boolean> {
    return Boolean(await News.findOne({ sourceUrl }).lean());
  },

  async create(item: NewNewsItem): Promise<void> {
    await News.create(item);
  },

  findPublishedBefore(cutoff: Date) {
    return News.find({ publishedAt: { $lt: cutoff } }).lean();
  },

  async deletePublishedBefore(cutoff: Date): Promise<number> {
    const { deletedCount } = await News.deleteMany({ publishedAt: { $lt: cutoff } });
    return deletedCount || 0;
  },

  /** Active City Gallery photos, reused as news covers. */
  async galleryCities(): Promise<GalleryCity[]> {
    const rows = await CityShowcase.find({ isActive: true }).select('city country imageUrl').lean<GalleryCity[]>();
    return rows.filter(r => r.city && r.country && r.imageUrl);
  },
};
