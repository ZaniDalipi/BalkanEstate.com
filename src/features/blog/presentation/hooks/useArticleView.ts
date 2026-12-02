import { useEffect } from 'react';
import { viewedKey } from '../../domain/articleQuery';
import { articlesApi } from '../../data/articlesApi';

/** Count one view per article per browser session. Failures are ignored. */
export const useArticleView = (slug: string | null) => {
  useEffect(() => {
    if (!slug) return;
    const key = viewedKey(slug);
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    articlesApi.recordView(slug).catch(() => {});
  }, [slug]);
};
