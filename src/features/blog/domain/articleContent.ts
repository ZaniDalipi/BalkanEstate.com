/**
 * Rules for showing an article's body. Pure: the sanitiser itself runs in the
 * presentation layer; this file decides *how* a body is shown and *what* it may keep.
 */

/**
 * Some articles are complete, styled HTML pages. Those are shown in a
 * sandboxed frame instead of being sanitised into the page.
 */
export const isFullHtmlPage = (content?: string | null): boolean =>
  !!content && (
    content.includes('<style') ||
    content.trimStart().startsWith('<!DOCTYPE') ||
    content.trimStart().startsWith('<html')
  );

/** What an ordinary article body may keep after sanitising (DOMPurify options). */
export const ARTICLE_HTML_POLICY = {
  ALLOWED_TAGS: [
    'p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'strong', 'em', 'u', 's', 'blockquote', 'code', 'pre',
    'ul', 'ol', 'li', 'a', 'img', 'hr', 'table', 'thead',
    'tbody', 'tr', 'th', 'td', 'figure', 'figcaption', 'span', 'div',
    'section', 'article', 'aside', 'header', 'footer', 'main', 'nav',
    'mark', 'small', 'sub', 'sup', 'del', 'ins',
  ],
  ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'target', 'rel', 'class', 'width', 'height', 'style'],
  ALLOW_DATA_ATTR: false,
  FORCE_BODY: true,
};
