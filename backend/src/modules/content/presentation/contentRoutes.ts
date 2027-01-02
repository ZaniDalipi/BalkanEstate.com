/**
 * Routers of the content module. Paths, methods and middleware are the same
 * as before the move:
 * - `articleRouter` is mounted at `/api/articles` (public),
 * - `newsRouter` at `/api/news` (public),
 * - `adminContentRouter` inside `modules/administration/presentation/adminRoutes.ts` under `/api/admin`,
 *   after that router's `protect` + `checkAdminRole`.
 */
import express from 'express';
import multer from 'multer';
import { logAdminAction } from '../../../middleware/adminAuth';
import * as articles from './articleController';
import * as news from './newsController';

export const articleRouter = express.Router();
articleRouter.get('/', articles.listArticles);
articleRouter.get('/categories', articles.listCategories);
articleRouter.get('/countries', articles.listCountries);
articleRouter.get('/tags', articles.listTags);
articleRouter.get('/:slug', articles.getArticle);
articleRouter.post('/:slug/view', articles.recordView);

export const newsRouter = express.Router();
newsRouter.get('/', news.listNews);
newsRouter.get('/countries', news.listNewsCountries);

/** Images for article bodies and covers: in memory, images only, max 10 MB. */
const articleImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

/** Admin-only; the parent admin router has already checked the session and role. */
export const adminContentRouter = express.Router();
adminContentRouter.get('/news', logAdminAction('VIEW_NEWS'), news.adminListNews);
adminContentRouter.post('/news/fetch', logAdminAction('TRIGGER_NEWS_FETCH'), news.adminFetchNews);
adminContentRouter.post('/news/cleanup', logAdminAction('TRIGGER_NEWS_CLEANUP'), news.adminCleanupNews);
adminContentRouter.delete('/news/:id', logAdminAction('DELETE_NEWS'), news.adminDeleteNews);
adminContentRouter.get('/articles', logAdminAction('VIEW_ARTICLES'), articles.adminListArticles);
adminContentRouter.post('/articles', logAdminAction('CREATE_ARTICLE'), articles.adminCreateArticle);
adminContentRouter.patch('/articles/:id', logAdminAction('UPDATE_ARTICLE'), articles.adminUpdateArticle);
adminContentRouter.patch('/articles/:id/publish', logAdminAction('TOGGLE_ARTICLE_STATUS'), articles.adminTogglePublish);
adminContentRouter.delete('/articles/:id', logAdminAction('DELETE_ARTICLE'), articles.adminDeleteArticle);
adminContentRouter.get('/articles/:id', logAdminAction('VIEW_ARTICLE'), articles.adminGetArticle);
adminContentRouter.post(
  '/articles/upload-image',
  logAdminAction('UPLOAD_ARTICLE_IMAGE'),
  articleImageUpload.single('image'),
  articles.adminUploadImage,
);
