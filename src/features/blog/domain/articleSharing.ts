/**
 * Share links for an article. Every link carries the article URL so it ends
 * up in the post or message on the target platform.
 */
export interface ShareLinks {
  twitter: string;
  linkedin: string;
  facebook: string;
  whatsapp: string;
  telegram: string;
  reddit: string;
  email: string;
}

export const shareLinks = (title: string, url: string): ShareLinks => ({
  twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}&via=balkanestate`,
  linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
  telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  reddit: `https://reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
  email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n\n${url}`)}`,
});

/**
 * The canonical article URL (origin + path), without any hash or query, so a
 * shared link is stable and matches the link-preview route.
 */
export const canonicalUrl = (location: { origin: string; pathname: string }): string =>
  `${location.origin}${location.pathname}`;
