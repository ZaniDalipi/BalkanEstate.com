import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { throwIfCancelled } from '../jobCancellation';
import robotsParser from 'robots-parser';
import { cronLogger } from '../../utils/logger';
import { crawlDelayMs, MAX_RETRY_AFTER_MS, retryAfterMs } from './politeness';
import { RATE_LIMITED_CODE } from './pageSkips';

// Realistic browser User-Agent — many Balkan portals (njuskalo.hr, halooglasi.com,
// imot.bg) block obvious bot UAs with 403/Cloudflare challenges. Identifying as a
// recent Chrome on macOS gives us reliable access for the public listings the user
// already has the right to view.
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/** Bot UA used only for robots.txt fetches so site owners can target us if they want. */
const ROBOTS_USER_AGENT = 'BalkanEstateBot/1.0 (+https://balkanestateai.com/bot)';

const DEFAULT_REQUEST_DELAY_MS = 1500;
const DEFAULT_TIMEOUT_MS = 20000;

interface RobotsCacheEntry {
  parser: ReturnType<typeof robotsParser>;
  /** The Crawl-delay robots.txt asks for (see crawlDelayMs); 0 when none. */
  crawlDelayMs: number;
  fetchedAt: number;
}

const robotsCache = new Map<string, RobotsCacheEntry>();
const ROBOTS_TTL_MS = 24 * 60 * 60 * 1000;

const lastRequestAt = new Map<string, number>();
/** A host that answered 429: no request goes to it before this time (its Retry-After). */
const pausedUntil = new Map<string, number>();
/** A host that answered 429 keeps at least this gap between requests for a while after. */
const slowedDown = new Map<string, { delayMs: number; until: number }>();
const SLOWDOWN_MS = 30 * 60 * 1000;
/** Times one request is retried after a 429 before its page fails. */
const MAX_429_RETRIES = 2;
/**
 * Per-host serialisation tail. We chain throttle waits on this promise so
 * parallel callers against the same host actually space out by `delay`
 * instead of all firing at once after a single sleep window.
 */
const hostQueue = new Map<string, Promise<void>>();

const hostOf = (url: string): string => {
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return '';
  }
};

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const fetchRobots = async (url: string, userAgent: string): Promise<RobotsCacheEntry | null> => {
  const host = hostOf(url);
  if (!host) return null;
  const cached = robotsCache.get(host);
  if (cached && Date.now() - cached.fetchedAt < ROBOTS_TTL_MS) return cached;

  const robotsUrl = `${new URL(url).protocol}//${host}/robots.txt`;
  let entry: RobotsCacheEntry;
  try {
    const { data, status } = await axios.get<string>(robotsUrl, {
      timeout: 8000,
      headers: { 'User-Agent': userAgent },
      responseType: 'text',
      validateStatus: (s) => s < 500,
    });
    const text = status < 400 && typeof data === 'string' ? data : '';
    const parser = robotsParser(robotsUrl, text);
    entry = { parser, crawlDelayMs: crawlDelayMs(text, parser.getCrawlDelay(userAgent)), fetchedAt: Date.now() };
  } catch {
    // If robots.txt fetch fails, fail-open (treat as allowed) and cache an empty parser to avoid retry storms.
    entry = { parser: robotsParser(robotsUrl, ''), crawlDelayMs: 0, fetchedAt: Date.now() };
  }
  robotsCache.set(host, entry);
  if (entry.crawlDelayMs > 0) logAdapter('robots.txt crawl-delay', { host, ms: entry.crawlDelayMs });
  return entry;
};

/**
 * Wait for this host's turn: `delay` after its previous request, and not
 * before a Retry-After it sent. Parallel callers queue on the host's tail so
 * they space out instead of all firing after one sleep.
 */
const waitTurn = async (host: string, delay: number, signal?: AbortSignal): Promise<void> => {
  const tail = hostQueue.get(host) ?? Promise.resolve();
  const released = tail.then(async () => {
    const last = lastRequestAt.get(host) ?? 0;
    const wait = Math.max(last + delay, pausedUntil.get(host) ?? 0) - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt.set(host, Date.now());
  });
  hostQueue.set(host, released);
  await released;
  if (hostQueue.get(host) === released) hostQueue.delete(host);
  // Stopped while waiting its turn: don't send the request.
  throwIfCancelled(signal);
};

export interface RequestOptions {
  userAgent?: string;
  requestDelayMs?: number;
  respectRobotsTxt?: boolean;
  timeout?: number;
  headers?: Record<string, string>;
  responseType?: AxiosRequestConfig['responseType'];
  /** Aborted when the job reading this page is cancelled (its feed was deleted). */
  signal?: AbortSignal;
}

/**
 * HTTP GET with robots.txt enforcement, polite delay, and a stable User-Agent.
 * All adapters route through this helper.
 */
export const httpGet = async <T = unknown>(url: string, options: RequestOptions = {}): Promise<AxiosResponse<T>> => {
  const userAgent = options.userAgent || DEFAULT_USER_AGENT;
  const respectRobots = options.respectRobotsTxt !== false;
  let delay = options.requestDelayMs ?? DEFAULT_REQUEST_DELAY_MS;

  if (respectRobots) {
    // We always check robots.txt against our bot UA so site owners that want to
    // block us specifically can do so via "User-Agent: BalkanEstateBot".
    const robots = await fetchRobots(url, ROBOTS_USER_AGENT);
    if (robots && !robots.parser.isAllowed(url, ROBOTS_USER_AGENT)) {
      throw new Error(`robots.txt disallows ${url}`);
    }
    // Never faster than the site asks: "Crawl-delay: 7" spaces requests 7s apart.
    if (robots) delay = Math.max(delay, robots.crawlDelayMs);
  }

  const host = hostOf(url);
  const slow = slowedDown.get(host);
  if (slow && slow.until > Date.now()) delay = Math.max(delay, slow.delayMs);

  // Build a realistic browser-like header set so anti-bot middleware (Cloudflare,
  // Imperva) doesn't refuse the request. Caller-supplied headers always win.
  const referer = (() => {
    try {
      const u = new URL(url);
      return `${u.protocol}//${u.host}/`;
    } catch { return undefined; }
  })();
  const browserHeaders: Record<string, string> = {
    'User-Agent': userAgent,
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9,hr;q=0.8,sr;q=0.7,bs;q=0.7,sl;q=0.6,bg;q=0.6,mk;q=0.6',
    'Accept-Encoding': 'gzip, deflate, br',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
    'Upgrade-Insecure-Requests': '1',
    ...(referer ? { Referer: referer } : {}),
  };

  for (let attempt = 0; ; attempt++) {
    if (host) await waitTurn(host, delay, options.signal);
    else throwIfCancelled(options.signal);
    try {
      return await axios.get<T>(url, {
        timeout: options.timeout ?? DEFAULT_TIMEOUT_MS,
        headers: { ...browserHeaders, ...(options.headers ?? {}) },
        responseType: options.responseType,
        maxRedirects: 5,
        decompress: true,
        validateStatus: (s) => s >= 200 && s < 400,
        signal: options.signal,
      });
    } catch (err) {
      throwIfCancelled(options.signal);
      // Rate-limited: pause the whole host for its Retry-After (every page of
      // this fetch waits, not just this one), then try this page again.
      if (axios.isAxiosError(err) && err.response?.status === 429 && host && attempt < MAX_429_RETRIES) {
        const wait = retryAfterMs(err.response.headers?.['retry-after'], Date.now(), Math.max(delay * 4, 30_000));
        if (wait <= MAX_RETRY_AFTER_MS) {
          pausedUntil.set(host, Math.max(pausedUntil.get(host) ?? 0, Date.now() + wait));
          // Stay slower afterwards too (every request to this host), so the
          // fetch doesn't run straight back into the limit.
          delay = Math.max(delay * 2, wait);
          slowedDown.set(host, { delayMs: delay, until: Date.now() + SLOWDOWN_MS });
          logAdapter('429, backing off', { host, waitMs: wait, attempt: attempt + 1 });
          continue;
        }
      }
      throw describeFailure(url, err, options.timeout);
    }
  }
};

/** A failed request, with a message that says why in words the owner can act on. */
const describeFailure = (url: string, err: unknown, timeout: number | undefined): unknown => {
  // Wrap with a more diagnostic message so the user can tell why it failed.
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 403) {
      return new Error(
        `${url} returned 403 — the site is blocking automated access (Cloudflare or anti-bot). ` +
          'Try the agency RSS feed, JSON API, or paste a JSON sample instead.'
      );
    }
    if (status === 404) {
      return new Error(`${url} returned 404 — the page does not exist. Double-check the URL.`);
    }
    if (status === 429) {
      // Coded, so the fetch can report the page as rate-limited rather than just "couldn't load".
      return Object.assign(
        new Error(`${url} returned 429 — rate-limited, even after waiting as the site asked. Try again later.`),
        { code: RATE_LIMITED_CODE }
      );
    }
    if (status && status >= 500) {
      return new Error(`${url} returned ${status} — the site is temporarily unavailable.`);
    }
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return new Error(`${url} timed out after ${timeout ?? DEFAULT_TIMEOUT_MS}ms.`);
    }
    if (err.code === 'ENOTFOUND') {
      return new Error(`Could not resolve ${url} — check the domain spelling.`);
    }
  }
  return err;
};

export const logAdapter = (msg: string, ctx?: Record<string, unknown>) => {
  cronLogger.info(`[adapter] ${msg}${ctx ? ' ' + JSON.stringify(ctx) : ''}`);
};
