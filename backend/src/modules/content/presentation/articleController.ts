/**
 * HTTP mapping for articles. Each handler reads the request, calls one use
 * case and sends the response; `handle()` answers errors (AppError → its
 * status, otherwise 500 with the endpoint's message, as before).
 */
import type { Request, Response } from 'express';
import { handle } from '../../../shared/http';
import { articleService } from '../application/articleService';

const query = (req: Request) => req.query as Record<string, unknown>;
const body = (req: Request) => (req.body ?? {}) as Record<string, unknown>;
const param = (req: Request, name: string) => String(req.params[name] || '');
const userId = (req: Request) => (req as Request & { user: { _id: { toString(): string } } }).user._id;

// ── Public ─────────────────────────────────────────────────────────────────

export const listArticles = handle(async (req, res) => {
  res.json(await articleService.listPublished(query(req)));
}, 'Failed to fetch articles');

export const listCategories = handle(async (_req, res) => {
  res.json({ categories: await articleService.categories() });
}, 'Failed to fetch categories');

export const listCountries = handle(async (_req, res) => {
  res.json({ countries: await articleService.countries() });
}, 'Failed to fetch countries');

export const listTags = handle(async (_req, res) => {
  res.json({ tags: await articleService.topTags() });
}, 'Failed to fetch tags');

export const getArticle = handle(async (req, res) => {
  res.json({ article: await articleService.getPublished(param(req, 'slug')) });
}, 'Failed to fetch article');

/** Fire-and-forget view counter: always 204, failures are ignored. */
export const recordView = async (req: Request, res: Response): Promise<void> => {
  try {
    await articleService.recordView(param(req, 'slug'));
  } catch {
    // View tracking is non-critical.
  } finally {
    res.status(204).end();
  }
};

// ── Admin ──────────────────────────────────────────────────────────────────

export const adminListArticles = handle(async (req, res) => {
  res.json(await articleService.listAll(query(req)));
}, 'Failed to fetch articles');

export const adminGetArticle = handle(async (req, res) => {
  res.json({ article: await articleService.getForEditing(param(req, 'id')) });
}, 'Failed to fetch article', { exposeError: true });

export const adminCreateArticle = handle(async (req, res) => {
  res.status(201).json({ article: await articleService.create(body(req), userId(req)) });
}, 'Failed to create article');

export const adminUpdateArticle = handle(async (req, res) => {
  res.json({ article: await articleService.update(param(req, 'id'), body(req)) });
}, 'Failed to update article');

export const adminTogglePublish = handle(async (req, res) => {
  res.json({ article: await articleService.togglePublish(param(req, 'id')) });
}, 'Failed to toggle article status', { exposeError: true });

export const adminDeleteArticle = handle(async (req, res) => {
  await articleService.remove(param(req, 'id'));
  res.json({ message: 'Article deleted' });
}, 'Failed to delete article', { exposeError: true });

export const adminUploadImage = handle(async (req, res) => {
  if (!req.file) {
    res.status(400).json({ message: 'No image file provided' });
    return;
  }
  res.json(await articleService.uploadImage(req.file.buffer, userId(req).toString()));
}, 'Failed to upload image', { exposeError: true });
