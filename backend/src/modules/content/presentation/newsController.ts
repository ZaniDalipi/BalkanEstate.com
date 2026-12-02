/**
 * HTTP mapping for news.
 */
import type { Request } from 'express';
import { handle } from '../../../shared/http';
import { newsService } from '../application/newsService';
import { cleanupOldNews, fetchAndStoreNews } from '../application/newsIngestion';
import { cleanupMonths } from '../domain/newsRules';

const query = (req: Request) => req.query as Record<string, unknown>;

// ── Public ─────────────────────────────────────────────────────────────────

export const listNews = handle(async (req, res) => {
  res.json(await newsService.listPublic(query(req)));
}, 'Failed to fetch news');

export const listNewsCountries = handle(async (_req, res) => {
  res.json({ countries: await newsService.countries() });
}, 'Failed to fetch countries');

// ── Admin ──────────────────────────────────────────────────────────────────

export const adminListNews = handle(async (req, res) => {
  res.json(await newsService.listForAdmin(query(req)));
}, 'Failed to fetch news');

export const adminFetchNews = handle(async (_req, res) => {
  const count = await fetchAndStoreNews();
  res.json({ message: `Fetched ${count} new articles` });
}, 'Failed to fetch news');

export const adminCleanupNews = handle(async (req, res) => {
  const count = await cleanupOldNews(cleanupMonths(req.body?.months));
  res.json({ message: `Cleaned up ${count} old articles` });
}, 'Failed to cleanup news');

export const adminDeleteNews = handle(async (req, res) => {
  await newsService.remove(String(req.params.id));
  res.json({ message: 'News article deleted' });
}, 'Failed to delete news article');
