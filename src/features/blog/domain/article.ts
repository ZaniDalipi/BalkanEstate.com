export type ArticleCategory = 'market' | 'investment' | 'regulation' | 'development' | 'tourism' | 'guide' | 'lifestyle';
export type ArticleStatus = 'draft' | 'published';

export interface ArticleAuthor {
  _id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  /** Their generated character, shown when there is no uploaded photo. */
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
}

export interface ArticleListItem {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: ArticleCategory;
  tags: string[];
  country?: string;
  countryCode?: string;
  coverImageUrl?: string;
  coverImageFit?: 'cover' | 'contain' | 'fill';
  author: ArticleAuthor;
  publishedAt?: string;
  readTime?: number;
  isFeatured: boolean;
  viewCount: number;
}

export interface ArticleDetail extends ArticleListItem {
  content: string;
  status: ArticleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ArticlesResponse {
  articles: ArticleListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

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
export const ARTICLE_CATEGORIES: readonly ArticleCategory[] = [
  'market', 'investment', 'regulation', 'development', 'tourism', 'guide', 'lifestyle',
];

export const isArticleCategory = (value: string): value is ArticleCategory =>
  (ARTICLE_CATEGORIES as readonly string[]).includes(value);

/** Flag shown next to a country name (articles store the English name). */
export const COUNTRY_FLAGS: Readonly<Record<string, string>> = {
  Albania: '🇦🇱', Serbia: '🇷🇸', Croatia: '🇭🇷', Greece: '🇬🇷',
  Montenegro: '🇲🇪', 'North Macedonia': '🇲🇰', Bulgaria: '🇧🇬',
  Kosovo: '🇽🇰', Slovenia: '🇸🇮', 'Bosnia & Herzegovina': '🇧🇦', Romania: '🇷🇴',
};

export const countryFlag = (country?: string): string => (country ? COUNTRY_FLAGS[country] ?? '' : '');

/** A facet row from `/articles/categories` or `/articles/countries`. */
export interface ArticleFacet { name: string; count: number }
