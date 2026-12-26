import express from 'express';
import request from 'supertest';
import Analytics from '../../../models/Analytics';
import { heatmap, track } from '..';
import { deviceOf } from '../domain/device';
import { pageGroupOf, pageOf } from '../domain/visitorEvent';

const app = express();
app.use(express.json());
app.post('/track', track);
app.get('/heatmap', heatmap);

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
const send = (body: unknown, userAgent = PHONE) => request(app).post('/track').set('User-Agent', userAgent).send(body as object);
const visit = async (sessionId: string, ...pages: string[]) => {
  for (const pagePath of pages) expect((await send({ eventType: 'page_view', sessionId, pagePath })).status).toBe(201);
};

describe('the heatmap of the admin', () => {
  it('shows pages, buttons, devices, ways through the site and the steps to a plan', async () => {
    await visit('visitor-one', '/en', '/en/search', '/en/property/house-in-tirana?token=secret', '/en/subscribe');
    await visit('visitor-two', '/sq', '/sq/search', '/sq/property/flat-in-skopje', '/sq/subscribe/');
    await visit('visitor-two', '/sq/subscribe');
    await send({ eventType: 'button_click', sessionId: 'visitor-one', pagePath: '/en/property/house-in-tirana', label: 'message_seller' });
    for (const eventType of ['subscription_button_click', 'subscription_modal_opened', 'subscription_checkout_started']) {
      await send({ eventType, sessionId: 'visitor-one', pagePath: '/en/subscribe', label: 'seller_pro_yearly' });
    }

    const { body } = await request(app).get('/heatmap?dateRange=today');
    expect(body.pageViews[0]).toEqual({ path: '/subscribe', views: 3, uniqueVisitors: 2 });
    expect(body.pageViews).toContainEqual({ path: '/', views: 2, uniqueVisitors: 2 });
    expect(body.pageViews).toContainEqual({ path: '/property/house-in-tirana', views: 1, uniqueVisitors: 1 });
    expect(body.buttonClicks).toEqual([{ button: 'message_seller', page: '/property/house-in-tirana', clicks: 1 }]);
    expect(body.userFlows).toContainEqual({ flow: '/ → /search → /property/… → /subscribe', count: 1 });
    expect(body.deviceBreakdown).toEqual({ mobile: 9 });
    expect(body.subscriptionFunnel).toEqual({ pricingPageViews: 3, subscribeButtonClicks: 1, modalOpened: 1, checkoutStarted: 1, completed: 0 });
    expect(await Analytics.countDocuments({ ipAddress: { $exists: true } })).toBe(0);
  });

  it('leaves out what happened before the chosen time', async () => {
    await Analytics.create({ eventType: 'page_view', category: 'navigation', action: 'x', pagePath: '/', label: '/', sessionId: 'long-ago', timestamp: new Date(Date.now() - 10 * 86_400_000) });
    expect((await request(app).get('/heatmap?dateRange=week')).body.pageViews).toEqual([]);
    expect((await request(app).get('/heatmap?dateRange=month')).body.pageViews).toHaveLength(1);
  });

  it.each([
    ['an event only the server may write', { eventType: 'admin_login', sessionId: 'visitor-one', pagePath: '/en' }],
    ['a name every object has', { eventType: 'constructor', sessionId: 'visitor-one', pagePath: '/en' }],
    ['no session', { eventType: 'page_view', pagePath: '/en' }],
    ['an object as the session', { eventType: 'page_view', sessionId: { $ne: null }, pagePath: '/en' }],
    ['a page on another site', { eventType: 'page_view', sessionId: 'visitor-one', pagePath: 'https://example.com' }],
    ['a page that is too long', { eventType: 'page_view', sessionId: 'visitor-one', pagePath: `/${'a'.repeat(400)}` }],
    ['a sentence as the button', { eventType: 'button_click', sessionId: 'visitor-one', pagePath: '/en', label: 'Call Ana Example now' }],
  ])('refuses %s', async (_what, body) => {
    expect((await send(body)).status).toBe(400);
    expect(await Analytics.countDocuments()).toBe(0);
  });
});

it('tells pages apart without the language', () => {
  expect(['/en', '/en/', '/en/search', '/enterprise', '/mk/agents/ana?x=1#y'].map(pageOf)).toEqual(['/', '/', '/search', '/enterprise', '/agents/ana']);
  expect(['/', '/search', '/agents/ana'].map(pageGroupOf)).toEqual(['/', '/search', '/agents/…']);
});

it('knows the device', () => {
  expect(deviceOf(PHONE)).toEqual({ deviceType: 'mobile', browser: 'Safari', os: 'iOS' });
  expect(deviceOf('Mozilla/5.0 (Linux; Android 14; SM-X710) Chrome/120 Safari/537')).toEqual({ deviceType: 'tablet', browser: 'Chrome', os: 'Android' });
  expect(deviceOf('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537 Edg/120')).toEqual({ deviceType: 'desktop', browser: 'Edge', os: 'Windows' });
});
