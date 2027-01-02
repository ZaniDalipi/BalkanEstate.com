/**
 * Contract tests for the content (blog + news) HTTP API.
 *
 * Written against the original route files BEFORE the move into
 * `modules/content`, then re-run unchanged against the module. They pin the
 * public contract that the SPA, the admin panel and the Cloudflare OG function
 * (`functions/_og-utils.ts` reads `/api/articles/:slug`) rely on: paths,
 * status codes and the full JSON bodies (ids and timestamps masked).
 *
 * Fixtures are created in `beforeEach` because the shared test setup empties
 * every collection after each test.
 */
import express, { Express } from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import User from '../../users/infrastructure/models/User';
import Article from '../infrastructure/models/Article';
import News from '../infrastructure/models/News';
import * as mediaService from '../../media/application/mediaService';
import adminRoutes from '../../administration/presentation/adminRoutes';
import { articleRouter, newsRouter } from '../module';
import { createMockUser } from '../../../__tests__/setup';
import sharp from 'sharp';

/** Uploads check a file's real type by its first bytes, so the image must be one. */
const realPng = () => sharp({ create: { width: 4, height: 4, channels: 3, background: '#336699' } }).png().toBuffer();

const OBJECT_ID = /^[0-9a-f]{24}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** Mask values that differ between runs so snapshots compare the shape and the stable values. */
const normalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, normalize(v)]),
    );
  }
  if (typeof value === 'string' && OBJECT_ID.test(value)) return '<id>';
  if (typeof value === 'string' && ISO_DATE.test(value)) return '<date>';
  return value;
};

const buildApp = (): Express => {
  const app = express();
  app.use(express.json());
  app.use('/api/articles', articleRouter);
  app.use('/api/news', newsRouter);
  app.use('/api/admin', adminRoutes);
  return app;
};

const tokenFor = (id: unknown) =>
  jwt.sign({ id: String(id), type: 'access' }, process.env.JWT_SECRET as string, { expiresIn: '1h' });

let app: Express;
let adminToken: string;
let buyerToken: string;
let ids: Record<string, string>;

beforeAll(() => {
  app = buildApp();
});

beforeEach(async () => {
  // Fixed avatar: the User model otherwise generates a random one.
  const admin = await User.create(createMockUser({
    email: 'admin@content.test', role: 'admin', name: 'Ada Admin', avatarOptions: '{"top":"fixed"}',
  }));
  const buyer = await User.create(createMockUser({ email: 'buyer@content.test', role: 'buyer' }));
  adminToken = tokenFor(admin._id);
  buyerToken = tokenFor(buyer._id);

  const base = { author: admin._id, content: '<p>Body text for the article.</p>' };
  const featured = await Article.create({
    ...base, title: 'Tirana prices climb', slug: 'tirana-prices-climb', excerpt: 'Prices in Tirana rose.',
    category: 'market', tags: ['tirana', 'prices'], country: 'Albania', countryCode: 'AL',
    status: 'published', publishedAt: new Date('2026-03-01T10:00:00Z'), isFeatured: true, viewCount: 5,
  });
  const second = await Article.create({
    ...base, title: 'Investing in Belgrade (2026)', slug: 'investing-in-belgrade', excerpt: 'Where to invest.',
    category: 'investment', tags: ['belgrade', 'prices'], country: 'Serbia', countryCode: 'RS',
    status: 'published', publishedAt: new Date('2026-04-01T10:00:00Z'),
  });
  const draft = await Article.create({
    ...base, title: 'Unfinished draft', slug: 'unfinished-draft', excerpt: 'Not public yet.',
    category: 'guide', tags: ['draft'], status: 'draft',
  });
  const newsA = await News.create({
    title: 'Albania housing market grows', excerpt: 'Growth continues.', country: 'Albania', countryCode: 'AL',
    source: 'Example News', sourceUrl: 'https://news.example/a', category: 'market',
    publishedAt: new Date('2026-05-01T10:00:00Z'), fetchedAt: new Date('2026-05-02T10:00:00Z'),
  });
  await News.create({
    title: 'Old Serbia property story', excerpt: 'From long ago.', country: 'Serbia', countryCode: 'RS',
    source: 'Example News', sourceUrl: 'https://news.example/b', category: 'investment',
    publishedAt: new Date('2020-01-01T10:00:00Z'), fetchedAt: new Date('2020-01-02T10:00:00Z'),
  });
  ids = { featured: String(featured._id), second: String(second._id), draft: String(draft._id), newsA: String(newsA._id) };
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('public articles API', () => {
  it('lists published articles, featured first, without content', async () => {
    const res = await request(app).get('/api/articles');
    expect(res.status).toBe(200);
    expect(res.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['tirana-prices-climb', 'investing-in-belgrade']);
    expect(res.body.articles[0].content).toBeUndefined();
    expect(normalize(res.body)).toMatchSnapshot();
  });

  it('filters by category, country, tag and search; ignores unknown categories', async () => {
    const byCat = await request(app).get('/api/articles?category=investment');
    expect(byCat.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['investing-in-belgrade']);

    const unknownCat = await request(app).get('/api/articles?category=bogus');
    expect(unknownCat.body.pagination.total).toBe(2);

    const byCountry = await request(app).get('/api/articles?country=Albania');
    expect(byCountry.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['tirana-prices-climb']);

    const allCountries = await request(app).get('/api/articles?country=All');
    expect(allCountries.body.pagination.total).toBe(2);

    const byTag = await request(app).get('/api/articles?tag=belgrade');
    expect(byTag.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['investing-in-belgrade']);

    // Search is a literal match on title/excerpt — regex characters are escaped.
    const literal = await request(app).get(`/api/articles?search=${encodeURIComponent('(2026)')}`);
    expect(literal.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['investing-in-belgrade']);
    const wildcard = await request(app).get(`/api/articles?search=${encodeURIComponent('.*')}`);
    expect(wildcard.body.articles).toEqual([]);
  });

  it('clamps page and limit', async () => {
    const res = await request(app).get('/api/articles?limit=999&page=0');
    expect(res.body.pagination).toEqual({ page: 1, limit: 50, total: 2, totalPages: 1 });
    const small = await request(app).get('/api/articles?limit=1&page=2');
    expect(small.body.pagination).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 });
    expect(small.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['investing-in-belgrade']);
  });

  it('returns facets: categories, countries and tags of published articles', async () => {
    const categories = await request(app).get('/api/articles/categories');
    const countries = await request(app).get('/api/articles/countries');
    const tags = await request(app).get('/api/articles/tags');
    expect(categories.status).toBe(200);
    expect(countries.status).toBe(200);
    expect(tags.status).toBe(200);
    // Facets are sorted by count; ties have no defined order, so sort ties by name here.
    const byCountThenName = (a: { name: string; count: number }, b: { name: string; count: number }) =>
      b.count - a.count || a.name.localeCompare(b.name);
    expect(normalize({
      categories: [...categories.body.categories].sort(byCountThenName),
      countries: [...countries.body.countries].sort(byCountThenName),
    })).toMatchSnapshot();
    expect(tags.body.tags[0]).toBe('prices');
    expect([...tags.body.tags].sort()).toEqual(['belgrade', 'prices', 'tirana']);
  });

  it('returns a published article by slug, and 404 for drafts and malformed slugs', async () => {
    const ok = await request(app).get('/api/articles/tirana-prices-climb');
    expect(ok.status).toBe(200);
    expect(normalize(ok.body)).toMatchSnapshot();

    const draft = await request(app).get('/api/articles/unfinished-draft');
    expect(draft.status).toBe(404);
    expect(draft.body).toEqual({ message: 'Article not found' });

    const malformed = await request(app).get('/api/articles/Bad_Slug');
    expect(malformed.status).toBe(404);
    expect(malformed.body).toEqual({ message: 'Article not found' });
  });

  it('counts a view with 204 and ignores malformed slugs', async () => {
    const res = await request(app).post('/api/articles/tirana-prices-climb/view');
    expect(res.status).toBe(204);
    expect((await Article.findById(ids.featured).lean())?.viewCount).toBe(6);

    const bad = await request(app).post('/api/articles/Bad_Slug/view');
    expect(bad.status).toBe(204);

    const draft = await request(app).post('/api/articles/unfinished-draft/view');
    expect(draft.status).toBe(204);
    expect((await Article.findById(ids.draft).lean())?.viewCount).toBe(0);
  });
});

describe('public news API', () => {
  it('lists news newest first with pagination, filtered by country', async () => {
    const all = await request(app).get('/api/news');
    expect(all.status).toBe(200);
    expect(normalize(all.body)).toMatchSnapshot();

    const albania = await request(app).get('/api/news?country=Albania&limit=500');
    expect(albania.body.articles).toHaveLength(1);
    expect(albania.body.pagination.limit).toBe(50);

    const everywhere = await request(app).get('/api/news?country=All');
    expect(everywhere.body.pagination.total).toBe(2);
  });

  it('lists news countries with counts', async () => {
    const res = await request(app).get('/api/news/countries');
    expect(res.status).toBe(200);
    expect([...res.body.countries].sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)))
      .toEqual([{ name: 'Albania', count: 1 }, { name: 'Serbia', count: 1 }]);
  });
});

describe('admin content API: access', () => {
  it('rejects anonymous and non-admin users', async () => {
    const anon = await request(app).get('/api/admin/articles');
    expect(anon.status).toBe(401);
    const buyer = await request(app).get('/api/admin/articles').set('Authorization', `Bearer ${buyerToken}`);
    expect(buyer.status).toBe(403);
    const buyerNews = await request(app).post('/api/admin/news/fetch').set('Authorization', `Bearer ${buyerToken}`);
    expect(buyerNews.status).toBe(403);
  });
});

describe('admin articles API', () => {
  const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${adminToken}`);

  it('lists every article, optionally by status', async () => {
    const all = await asAdmin(request(app).get('/api/admin/articles'));
    expect(all.status).toBe(200);
    expect(all.body.pagination).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });
    expect(normalize(all.body)).toMatchSnapshot();

    const drafts = await asAdmin(request(app).get('/api/admin/articles?status=draft'));
    expect(drafts.body.articles.map((a: { slug: string }) => a.slug)).toEqual(['unfinished-draft']);
  });

  it('gets one article for editing, 404 when missing', async () => {
    const ok = await asAdmin(request(app).get(`/api/admin/articles/${ids.draft}`));
    expect(ok.status).toBe(200);
    expect(ok.body.article.author).toEqual({ _id: expect.any(String), name: 'Ada Admin', email: 'admin@content.test' });
    const missing = await asAdmin(request(app).get('/api/admin/articles/aaaaaaaaaaaaaaaaaaaaaaaa'));
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: 'Article not found' });
  });

  it('creates an article: required fields, whitelisted values, publish date', async () => {
    const missing = await asAdmin(request(app).post('/api/admin/articles').send({ title: 'Only a title' }));
    expect(missing.status).toBe(400);
    expect(missing.body).toEqual({ message: 'Missing required fields: content, excerpt' });

    const created = await asAdmin(request(app).post('/api/admin/articles').send({
      title: '  New Guide  ', content: '<p>hello world</p>', excerpt: ' Short ', category: 'bogus',
      tags: ['a', 3, 'b'], country: ' Greece ', countryCode: 'grx', coverImageFit: 'stretch',
      status: 'published', isFeatured: 'yes',
    }));
    expect(created.status).toBe(201);
    const a = created.body.article;
    expect(a).toMatchObject({
      title: 'New Guide', excerpt: 'Short', category: 'guide', tags: ['a', 'b'], country: 'Greece',
      countryCode: 'GR', coverImageFit: 'cover', status: 'published', isFeatured: false, readTime: 1,
    });
    expect(a.publishedAt).toMatch(ISO_DATE);
    expect(a.slug).toMatch(/^new-guide-[a-z0-9]+$/);

    const draft = await asAdmin(request(app).post('/api/admin/articles').send({
      title: 'Draft guide', content: 'x', excerpt: 'y', status: 'weird',
    }));
    expect(draft.body.article.status).toBe('draft');
    expect(draft.body.article.publishedAt).toBeUndefined();
  });

  it('reports schema validation failures as 400 VALIDATION_ERROR', async () => {
    const res = await asAdmin(request(app).post('/api/admin/articles').send({
      title: 'x'.repeat(301), content: 'body', excerpt: 'e',
    }));
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('updates an article, keeping the quirks the admin form relies on', async () => {
    const res = await asAdmin(request(app).patch(`/api/admin/articles/${ids.featured}`).send({
      title: 'Tirana prices climb again', category: 'nope', tags: ['x'], isFeatured: false,
    }));
    expect(res.status).toBe(200);
    expect(res.body.article).toMatchObject({
      title: 'Tirana prices climb again', category: 'market', tags: ['x'], isFeatured: false, slug: 'tirana-prices-climb',
    });
    // Quirk preserved: country and countryCode are cleared when the PATCH omits them.
    expect(res.body.article.country).toBeUndefined();
    expect(res.body.article.countryCode).toBeUndefined();

    const publish = await asAdmin(request(app).patch(`/api/admin/articles/${ids.draft}`).send({ status: 'published' }));
    expect(publish.body.article.status).toBe('published');
    expect(publish.body.article.publishedAt).toMatch(ISO_DATE);

    const missing = await asAdmin(request(app).patch('/api/admin/articles/aaaaaaaaaaaaaaaaaaaaaaaa').send({ title: 'x' }));
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: 'Article not found' });
  });

  it('toggles publish state and keeps the first publish date', async () => {
    const before = await Article.findById(ids.featured).lean();
    const unpublish = await asAdmin(request(app).patch(`/api/admin/articles/${ids.featured}/publish`));
    expect(unpublish.status).toBe(200);
    expect(unpublish.body.article.status).toBe('draft');
    const republish = await asAdmin(request(app).patch(`/api/admin/articles/${ids.featured}/publish`));
    expect(republish.body.article.status).toBe('published');
    expect(new Date(republish.body.article.publishedAt).getTime()).toBe(before?.publishedAt?.getTime());

    const firstPublish = await asAdmin(request(app).patch(`/api/admin/articles/${ids.draft}/publish`));
    expect(firstPublish.body.article.publishedAt).toMatch(ISO_DATE);

    const missing = await asAdmin(request(app).patch('/api/admin/articles/aaaaaaaaaaaaaaaaaaaaaaaa/publish'));
    expect(missing.status).toBe(404);
  });

  it('deletes an article and its stored cover', async () => {
    await Article.updateOne({ _id: ids.second }, { coverImagePublicId: 'covers/abc' });
    const deleteImage = jest.spyOn(mediaService, 'deleteImage').mockResolvedValue(undefined as never);

    const res = await asAdmin(request(app).delete(`/api/admin/articles/${ids.second}`));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Article deleted' });
    expect(deleteImage).toHaveBeenCalledWith('covers/abc');
    expect(await Article.findById(ids.second)).toBeNull();

    const missing = await asAdmin(request(app).delete(`/api/admin/articles/${ids.second}`));
    expect(missing.status).toBe(404);
  });

  it('uploads an article image', async () => {
    const none = await asAdmin(request(app).post('/api/admin/articles/upload-image'));
    expect(none.status).toBe(400);
    expect(none.body).toEqual({ message: 'No image file provided' });

    const upload = jest.spyOn(mediaService, 'uploadMedia')
      .mockResolvedValue({ url: 'https://media.example/a.webp', publicId: 'articles/a' } as never);
    const ok = await asAdmin(request(app).post('/api/admin/articles/upload-image'))
      .attach('image', await realPng(), { filename: 'a.png', contentType: 'image/png' });
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ url: 'https://media.example/a.webp', publicId: 'articles/a' });
    expect(upload).toHaveBeenCalledWith(expect.any(Buffer), 'site-content', {}, { maxWidth: 1920, maxHeight: 1080 });
  });
});

describe('admin news API', () => {
  const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${adminToken}`);

  it('lists news for admins with pagination', async () => {
    const res = await asAdmin(request(app).get('/api/admin/news?country=Serbia'));
    expect(res.status).toBe(200);
    expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
  });

  it('deletes a news item, 404 when missing', async () => {
    const res = await asAdmin(request(app).delete(`/api/admin/news/${ids.newsA}`));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'News article deleted' });
    const missing = await asAdmin(request(app).delete(`/api/admin/news/${ids.newsA}`));
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: 'News article not found' });
  });

  it('cleans up news older than N months', async () => {
    // 2026-05 item is kept, 2020 item is removed (cutoff is relative to today).
    const res = await asAdmin(request(app).post('/api/admin/news/cleanup').send({ months: 12 }));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Cleaned up 1 old articles' });
    expect(await News.countDocuments()).toBe(1);
  });

  it('fetches news from RSS, classifies and de-duplicates it', async () => {
    const rss = `<rss><channel>
      <item><title><![CDATA[Tirana apartment construction boom]]></title><link>https://news.example/new</link>
        <pubDate>Mon, 01 Jun 2026 10:00:00 GMT</pubDate><source url="x">Example</source>
        <description><![CDATA[<b>New residential</b> building projects in Albania]]></description></item>
      <item><title>Weather today</title><link>https://news.example/weather</link><description>Sunny in Paris</description></item>
    </channel></rss>`;
    jest.spyOn(axios, 'get').mockImplementation(async (url: string) => {
      if (String(url).includes('news.example')) throw new Error('no page fetches in tests');
      return { data: rss } as never;
    });

    const res = await asAdmin(request(app).post('/api/admin/news/fetch'));
    expect(res.status).toBe(200);
    // Google News items are stored per query country; the same link is stored once.
    expect(res.body).toEqual({ message: 'Fetched 2 new articles' });

    const stored = await News.find({ sourceUrl: { $in: ['https://news.example/new', 'https://news.example/weather'] } }).lean();
    const byUrl = Object.fromEntries(stored.map(n => [n.sourceUrl, n]));
    expect(byUrl['https://news.example/new']).toMatchObject({
      country: 'Albania', countryCode: 'AL', category: 'development',
      excerpt: 'New residential building projects in Albania',
    });
    expect(byUrl['https://news.example/weather']).toMatchObject({ category: 'market', excerpt: 'Sunny in Paris' });
  });
});
