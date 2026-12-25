import { BASE_URL, LANG_PREFIX, SITE_ORIGIN } from './seoConfig';

/** An app path with its language prefix and trailing slash removed ("/" for home). */
export function stripLanguage(pathname: string): string {
  const rest = pathname.replace(LANG_PREFIX, '').replace(/\/+$/, '');
  return rest.startsWith('/') ? rest : `/${rest}`;
}

/**
 * The canonical URL for a page: production origin, language prefix, no query
 * string unless the caller passed one on purpose, no trailing slash.
 *
 * Every page is served under /{lang}/…; an unprefixed URL is only a redirect,
 * so a canonical without the prefix (which some pages used to pass) would
 * point search engines at a redirect instead of the page.
 */
export function canonicalFor(href: string | undefined, lang: string): string {
  const fallback = typeof window !== 'undefined' ? window.location.pathname : '/';
  let pathname = fallback;
  let search = '';
  if (href) {
    try {
      const url = new URL(href, SITE_ORIGIN);
      // A canonical on someone else's site is the caller's explicit choice.
      if (url.origin !== SITE_ORIGIN && url.origin !== BASE_URL) return url.href;
      pathname = url.pathname;
      search = url.search;
    } catch {
      /* keep the current path */
    }
  }
  const prefix = pathname.match(LANG_PREFIX)?.[1] ?? lang;
  const path = stripLanguage(pathname);
  return `${SITE_ORIGIN}/${prefix}${path === '/' ? '' : path}${search}`;
}
