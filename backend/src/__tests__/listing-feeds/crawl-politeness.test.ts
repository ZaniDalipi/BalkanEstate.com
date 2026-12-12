/**
 * Fetching a feed must keep to what the site asks: robots.txt's Crawl-delay
 * between requests, and a 429's Retry-After before trying again.
 */

jest.mock('axios', () => {
  const actual = jest.requireActual('axios');
  return { ...actual, __esModule: true, default: { ...actual.default, get: jest.fn(), isAxiosError: actual.isAxiosError } };
});

import axios, { AxiosError, AxiosHeaders } from 'axios';
import { httpGet } from '../../services/listingAdapters/httpClient';
import { crawlDelayMs, retryAfterMs } from '../../services/listingAdapters/politeness';

const get = axios.get as jest.Mock;

const robots = (host: string, body: string) => (url: string) =>
  url === `https://${host}/robots.txt` ? Promise.resolve({ status: 200, data: body }) : undefined;

const tooMany = (retryAfter: string) => {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('429', 'ERR_BAD_REQUEST', config, null, {
    status: 429, statusText: 'Too Many Requests', data: '', config,
    headers: { 'retry-after': retryAfter },
  });
};

describe('crawlDelayMs', () => {
  const txt = 'User-agent: *\nDisallow: /api/\n\nUser-agent: ClaudeBot\nUser-agent: GPTBot\nCrawl-delay: 7\n';

  it('uses our own group\'s delay when it has one', () => {
    expect(crawlDelayMs(txt, 2)).toBe(2000);
  });

  it('otherwise keeps to the strictest delay the site asks of any crawler', () => {
    expect(crawlDelayMs(txt, undefined)).toBe(7000);
    expect(crawlDelayMs('User-agent: a\nCrawl-delay: 3\nUser-agent: b\ncrawl-delay : 10\n', undefined)).toBe(10000);
  });

  it('is 0 when robots.txt sets no delay', () => {
    expect(crawlDelayMs('User-agent: *\nDisallow:\n', undefined)).toBe(0);
  });
});

describe('retryAfterMs', () => {
  it('reads seconds and HTTP dates, else the fallback', () => {
    expect(retryAfterMs('7', 0, 99)).toBe(7000);
    expect(retryAfterMs(['3'], 0, 99)).toBe(3000);
    const now = Date.parse('2026-12-12T10:00:00Z');
    expect(retryAfterMs('Sat, 12 Dec 2026 10:00:30 GMT', now, 99)).toBe(30000);
    expect(retryAfterMs(undefined, 0, 99)).toBe(99);
    expect(retryAfterMs('soon', 0, 99)).toBe(99);
  });
});

describe('httpGet', () => {
  beforeEach(() => get.mockReset());

  it('spaces requests to a host by its robots.txt Crawl-delay', async () => {
    const robotsFor = robots('slow.example', 'User-agent: ClaudeBot\nCrawl-delay: 0.3\n');
    const sentAt: number[] = [];
    get.mockImplementation((url: string) => {
      const r = robotsFor(url);
      if (r) return r;
      sentAt.push(Date.now());
      return Promise.resolve({ status: 200, data: 'ok' });
    });

    await httpGet('https://slow.example/a', { requestDelayMs: 0 });
    await httpGet('https://slow.example/b', { requestDelayMs: 0 });
    expect(sentAt).toHaveLength(2);
    expect(sentAt[1] - sentAt[0]).toBeGreaterThanOrEqual(280);
  });

  it('waits out a 429\'s Retry-After, then tries again', async () => {
    const robotsFor = robots('busy.example', '');
    const sentAt: number[] = [];
    get.mockImplementation((url: string) => {
      const r = robotsFor(url);
      if (r) return r;
      sentAt.push(Date.now());
      return sentAt.length === 1 ? Promise.reject(tooMany('0.3')) : Promise.resolve({ status: 200, data: 'ok' });
    });

    const res = await httpGet('https://busy.example/a', { requestDelayMs: 0 });
    expect(res.data).toBe('ok');
    expect(sentAt).toHaveLength(2);
    expect(sentAt[1] - sentAt[0]).toBeGreaterThanOrEqual(280);
  });

  it('gives up on the page when the site keeps answering 429', async () => {
    const robotsFor = robots('full.example', '');
    get.mockImplementation((url: string) => robotsFor(url) ?? Promise.reject(tooMany('0.05')));
    await expect(httpGet('https://full.example/a', { requestDelayMs: 0 })).rejects.toMatchObject({
      message: expect.stringMatching(/429/),
      code: 'RATE_LIMITED',
    });
    expect(get.mock.calls.filter(([u]) => u === 'https://full.example/a')).toHaveLength(3);
  });
});
