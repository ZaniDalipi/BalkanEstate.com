import { ARTICLE_CATEGORIES, type ArticleCategory } from '@/backend/src/contracts/content';

// The API's shapes, from its contract (shared with the API and the functions), under the blog's names.
export type {
  ArticleCategory,
  ArticleStatus,
  ArticleAuthorDTO as ArticleAuthor,
  ArticleListItemDTO as ArticleListItem,
  ArticleDetailDTO as ArticleDetail,
  ArticlesPageDTO as ArticlesResponse,
  ArticleFacetDTO as ArticleFacet,
} from '@/backend/src/contracts/content';

export interface ArticleFilters {
  category?: ArticleCategory;
  country?: string;
  tag?: string;
  featured?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

/** Every category, in the order the filters show them. */
export { ARTICLE_CATEGORIES };

export const isArticleCategory = (value: string): value is ArticleCategory =>
  (ARTICLE_CATEGORIES as readonly string[]).includes(value);

/** Flag shown next to a country name (articles store the English name). */
export const COUNTRY_FLAGS: Readonly<Record<string, string>> = {
  Albania: '🇦🇱', Serbia: '🇷🇸', Croatia: '🇭🇷', Greece: '🇬🇷',
  Montenegro: '🇲🇪', 'North Macedonia': '🇲🇰', Bulgaria: '🇧🇬',
  Kosovo: '🇽🇰', Slovenia: '🇸🇮', 'Bosnia & Herzegovina': '🇧🇦', Romania: '🇷🇴',
};

export const countryFlag = (country?: string): string => (country ? COUNTRY_FLAGS[country] ?? '' : '');

