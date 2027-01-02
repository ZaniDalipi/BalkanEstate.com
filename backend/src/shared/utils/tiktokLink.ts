/**
 * TikTok short links are opened by the server to find the video behind them,
 * so the address has to be TikTok's own, on every hop: "contains tiktok.com
 * somewhere" would let anybody make the server call addresses of their choice.
 */
const HOSTS = new Set(['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com']);
const MAX_HOPS = 5;

export const tiktokUrl = (value: unknown, base?: string): URL | null => {
  if (typeof value !== 'string' || value.length > 500) return null;
  try {
    const url = new URL(value, base);
    const trusted = url.protocol === 'https:' && !url.port && !url.username && !url.password && HOSTS.has(url.hostname);
    return trusted ? url : null;
  } catch {
    return null;
  }
};

export const isTikTokShortLink = (url: URL): boolean =>
  /^v[mt]\./.test(url.hostname) ? url.pathname.length > 1 : /^\/t\/[^/]+/.test(url.pathname);

/** Follows the redirects by hand and stops at the first one that leaves TikTok. */
export const followTikTok = async (start: URL, init: RequestInit): Promise<{ status: number; url: string } | null> => {
  let url: URL | null = start;
  for (let hop = 0; url && hop < MAX_HOPS; hop += 1) {
    // The video's own page needs no reading: its address says it all.
    if (/\/video\/\d+/.test(url.pathname)) return { status: 200, url: url.href };
    const response: Response = await fetch(url, { ...init, redirect: 'manual' });
    const next: string | null = response.headers.get('location');
    await response.body?.cancel().catch(() => undefined);
    if (response.status < 300 || response.status >= 400 || !next) return { status: response.status, url: url.href };
    url = tiktokUrl(next, url.href);
  }
  return null;
};
